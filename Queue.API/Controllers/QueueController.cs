using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Queue.API.Data;
using Queue.API.Hubs;
using Queue.API.Services;
using Queue.API.Shared;

namespace Queue.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class QueueController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly QueueStateService _state;
        private readonly IHubContext<QueueHub> _hubContext;

        public QueueController(AppDbContext context, QueueStateService state, IHubContext<QueueHub> hubContext)
        {
            _context    = context;
            _state      = state;
            _hubContext = hubContext;
        }

        // ── GET api/queue/new-queue?serviceName=Teller ───────────────────────
        /// <summary>
        /// Daftarkan nomor antrian baru ke DB dan in-memory state, lalu broadcast QueueUpdate.
        /// Frontend /take menggunakan AddQueue via SignalR, endpoint ini tetap tersedia
        /// untuk integrasi sistem lain.
        /// </summary>
        [HttpGet("new-queue")]
        public async Task<IActionResult> NewQueue(string serviceName)
        {
            if (!Enum.TryParse<AppEnum.ServiceType>(serviceName, out _))
                return BadRequest("Invalid service name.");

            var today      = DateTimeOffset.UtcNow.Date;
            var lastNumber = await _context.Queues
                .Where(q => q.ServiceName == serviceName && q.Date.Date == today)
                .MaxAsync(q => (int?)q.QueueNumber) ?? 0;

            var queueNumber  = lastNumber + 1;
            var ticketNumber = AppEnum.FormatTicket(serviceName, queueNumber);
            var now          = DateTimeOffset.UtcNow;

            var row = new Models.Queue
            {
                Date          = now,
                ServiceName   = serviceName,
                ServiceType   = (int)Enum.Parse<AppEnum.ServiceType>(serviceName),
                QueueNumber   = queueNumber,
                TicketNumber  = ticketNumber,
                ServiceStatus = AppEnum.ServiceStatus.Waiting.ToString(),
                RegisteredAt  = now,
            };
            _context.Queues.Add(row);
            await _context.SaveChangesAsync();

            // Sync ke in-memory state
            await _state.AddQueueAsync(ticketNumber, serviceName);

            // Broadcast ke semua client SignalR
            await _hubContext.Clients.All.SendAsync("QueueUpdate", _state.GetState());

            return Ok(new { ticketNumber, queueNumber, registeredAt = now });
        }

        // ── GET api/queue/get-queues ─────────────────────────────────────────
        /// <summary>Kembalikan seluruh antrian hari ini, dikelompokkan per layanan.</summary>
        [HttpGet("get-queues")]
        public async Task<IActionResult> GetQueues()
        {
            var today  = DateTimeOffset.UtcNow.Date;
            var queues = await _context.Queues
                .Where(q => q.Date.Date == today)
                .OrderBy(q => q.RegisteredAt)
                .ToListAsync();

            var response = queues
                .GroupBy(q => q.ServiceName)
                .Select(g => new GetQueueResponse
                {
                    ServiceName    = g.Key,
                    QueueWaiting   = g.Where(x => x.ServiceStatus == AppEnum.ServiceStatus.Waiting.ToString())
                                      .Select(x => x.TicketNumber).ToList(),
                    QueueServing   = g.Where(x => x.ServiceStatus == AppEnum.ServiceStatus.Serving.ToString())
                                      .Select(x => x.TicketNumber).FirstOrDefault(),
                    QueueCompleted = g.Where(x => x.ServiceStatus == AppEnum.ServiceStatus.Completed.ToString())
                                      .Select(x => x.TicketNumber).ToList(),
                    QueueSkipped   = g.Where(x => x.ServiceStatus == AppEnum.ServiceStatus.Skipped.ToString())
                                      .Select(x => x.TicketNumber).ToList(),
                }).ToList();

            return Ok(response);
        }
    }

    #region DTOs
    public class GetQueueResponse
    {
        public string ServiceName { get; set; } = null!;
        public List<string> QueueWaiting   { get; set; } = [];
        public string?      QueueServing   { get; set; }
        public List<string> QueueCompleted { get; set; } = [];
        public List<string> QueueSkipped   { get; set; } = [];
    }
    #endregion
}
