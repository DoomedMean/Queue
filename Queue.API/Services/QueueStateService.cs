using Microsoft.EntityFrameworkCore;
using Queue.API.Data;
using Queue.API.Dtos;
using Queue.API.Shared;

namespace Queue.API.Services
{
    /// <summary>
    /// Singleton service yang menjaga in-memory state antrian dan mempersist setiap
    /// perubahan ke database.  State di-load dari DB saat startup melalui InitializeAsync.
    /// </summary>
    public class QueueStateService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly SemaphoreSlim _sem = new(1, 1);

        private readonly List<QueueServingItem> _servingList = [];
        private readonly List<QueueWaitingItem> _waitingList = [];

        public QueueStateService(IServiceScopeFactory scopeFactory)
        {
            _scopeFactory = scopeFactory;
        }

        // ── Init ─────────────────────────────────────────────────────────────
        /// <summary>Load state hari ini dari database ke memori.</summary>
        public async Task InitializeAsync()
        {
            await _sem.WaitAsync();
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                var today = DateTimeOffset.UtcNow.Date;
                var rows = await db.Queues
                    .Where(q => q.Date.Date == today
                             && q.ServiceStatus != AppEnum.ServiceStatus.Completed.ToString()
                             && q.ServiceStatus != AppEnum.ServiceStatus.Skipped.ToString())
                    .OrderBy(q => q.RegisteredAt)
                    .ToListAsync();

                foreach (var r in rows)
                {
                    if (r.ServiceStatus == AppEnum.ServiceStatus.Serving.ToString())
                    {
                        _servingList.Add(new QueueServingItem
                        {
                            QueueNumber  = r.TicketNumber,
                            CounterName  = r.CounterName ?? string.Empty,
                            ServiceName  = r.ServiceName,
                            CalledAt     = (r.CalledAt ?? r.RegisteredAt).ToString("o"),
                        });
                    }
                    else
                    {
                        _waitingList.Add(new QueueWaitingItem
                        {
                            QueueNumber  = r.TicketNumber,
                            ServiceName  = r.ServiceName,
                            RegisteredAt = r.RegisteredAt.ToString("o"),
                        });
                    }
                }
            }
            finally { _sem.Release(); }
        }

        // ── Baca state ───────────────────────────────────────────────────────
        public QueueUpdatePayload GetState()
        {
            _sem.Wait();
            try
            {
                return new QueueUpdatePayload
                {
                    ServingList = [.. _servingList],
                    WaitingList = [.. _waitingList.OrderBy(x => x.RegisteredAt)],
                };
            }
            finally { _sem.Release(); }
        }

        // ── AddQueue ─────────────────────────────────────────────────────────
        public async Task AddQueueAsync(string queueNumber, string serviceName)
        {
            await _sem.WaitAsync();
            try
            {
                if (_waitingList.Any(x => x.QueueNumber == queueNumber))
                    return;

                var now = DateTimeOffset.UtcNow;

                _waitingList.Add(new QueueWaitingItem
                {
                    QueueNumber  = queueNumber,
                    ServiceName  = serviceName,
                    RegisteredAt = now.ToString("o"),
                });

                await PersistAddAsync(queueNumber, serviceName, now);
            }
            finally { _sem.Release(); }
        }

        // ── CallNext ─────────────────────────────────────────────────────────
        public async Task<QueueCalledPayload?> CallNextAsync(string counterName, string serviceName)
        {
            await _sem.WaitAsync();
            try
            {
                var next = _waitingList
                    .Where(x => x.ServiceName.Equals(serviceName, StringComparison.OrdinalIgnoreCase))
                    .OrderBy(x => x.RegisteredAt)
                    .FirstOrDefault();

                if (next is null) return null;

                return await MoveToServingAsync(next.QueueNumber, counterName, serviceName);
            }
            finally { _sem.Release(); }
        }

        // ── CallSpecific ─────────────────────────────────────────────────────
        public async Task<QueueCalledPayload?> CallSpecificAsync(string queueNumber, string counterName, string serviceName)
        {
            await _sem.WaitAsync();
            try
            {
                return await MoveToServingAsync(queueNumber, counterName, serviceName);
            }
            finally { _sem.Release(); }
        }

        // ── CompleteQueue ────────────────────────────────────────────────────
        public async Task<bool> CompleteQueueAsync(string queueNumber, string counterName)
        {
            await _sem.WaitAsync();
            try
            {
                var item = _servingList.FirstOrDefault(x =>
                    x.QueueNumber == queueNumber && x.CounterName == counterName);
                if (item is null) return false;

                _servingList.Remove(item);
                await PersistStatusAsync(queueNumber, AppEnum.ServiceStatus.Completed);
                return true;
            }
            finally { _sem.Release(); }
        }

        // ── SkipQueue ────────────────────────────────────────────────────────
        public async Task<bool> SkipQueueAsync(string queueNumber)
        {
            await _sem.WaitAsync();
            try
            {
                var item = _waitingList.FirstOrDefault(x => x.QueueNumber == queueNumber);
                if (item is null) return false;

                _waitingList.Remove(item);
                await PersistStatusAsync(queueNumber, AppEnum.ServiceStatus.Skipped);
                return true;
            }
            finally { _sem.Release(); }
        }

        // ── Private helpers ──────────────────────────────────────────────────

        private async Task<QueueCalledPayload?> MoveToServingAsync(
            string queueNumber, string counterName, string serviceName)
        {
            var waiting = _waitingList.FirstOrDefault(x => x.QueueNumber == queueNumber);
            if (waiting is null) return null;

            _waitingList.Remove(waiting);

            // Satu loket hanya boleh punya satu entry aktif
            var existing = _servingList.FirstOrDefault(x => x.CounterName == counterName);
            if (existing is not null)
            {
                _servingList.Remove(existing);
                await PersistStatusAsync(existing.QueueNumber, AppEnum.ServiceStatus.Completed);
            }

            var now = DateTimeOffset.UtcNow;
            _servingList.Add(new QueueServingItem
            {
                QueueNumber = queueNumber,
                CounterName = counterName,
                ServiceName = serviceName,
                CalledAt    = now.ToString("o"),
            });

            await PersistCallAsync(queueNumber, counterName, now);

            return new QueueCalledPayload
            {
                QueueNumber = queueNumber,
                CounterName = counterName,
                ServiceName = serviceName,
            };
        }

        // ── DB operations ────────────────────────────────────────────────────

        private async Task PersistAddAsync(string ticketNumber, string serviceName, DateTimeOffset now)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            // Cari baris dengan nomor terbesar hari ini untuk service ini
            var prefix    = AppEnum.GetPrefix(serviceName);
            var today     = now.Date;

            // Hitung QueueNumber berikutnya
            var lastNumber = await db.Queues
                .Where(q => q.ServiceName == serviceName && q.Date.Date == today)
                .MaxAsync(q => (int?)q.QueueNumber) ?? 0;

            var queueNumber = lastNumber + 1;
            var ticket      = AppEnum.FormatTicket(serviceName, queueNumber);

            // Jika tiket sudah ada (AddQueue dari Hub sudah generate di frontend), gunakan saja
            // Atau simpan record baru sesuai ticketNumber yang dikirim frontend
            db.Queues.Add(new Models.Queue
            {
                Date          = now,
                ServiceName   = serviceName,
                ServiceType   = GetServiceType(serviceName),
                QueueNumber   = queueNumber,
                TicketNumber  = ticketNumber,
                ServiceStatus = AppEnum.ServiceStatus.Waiting.ToString(),
                RegisteredAt  = now,
            });

            await db.SaveChangesAsync();
        }

        private async Task PersistCallAsync(string ticketNumber, string counterName, DateTimeOffset calledAt)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var row = await db.Queues.FirstOrDefaultAsync(q => q.TicketNumber == ticketNumber
                                                            && q.Date.Date == calledAt.Date);
            if (row is null) return;

            row.ServiceStatus = AppEnum.ServiceStatus.Serving.ToString();
            row.CounterName   = counterName;
            row.CalledAt      = calledAt;
            await db.SaveChangesAsync();
        }

        private async Task PersistStatusAsync(string ticketNumber, AppEnum.ServiceStatus status)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var today = DateTimeOffset.UtcNow.Date;
            var row   = await db.Queues.FirstOrDefaultAsync(q => q.TicketNumber == ticketNumber
                                                              && q.Date.Date == today);
            if (row is null) return;

            row.ServiceStatus = status.ToString();
            await db.SaveChangesAsync();
        }

        private static int GetServiceType(string serviceName)
            => Enum.TryParse<AppEnum.ServiceType>(serviceName, out var t) ? (int)t : 0;
    }
}

