namespace Queue.API.Services
{
    /// <summary>
    /// IHostedService yang memanggil QueueStateService.InitializeAsync() saat aplikasi start,
    /// sehingga in-memory state terisi dari database sebelum menerima koneksi SignalR.
    /// </summary>
    public class QueueStateInitializer : IHostedService
    {
        private readonly QueueStateService _queueState;

        public QueueStateInitializer(QueueStateService queueState)
        {
            _queueState = queueState;
        }

        public async Task StartAsync(CancellationToken cancellationToken)
        {
            await _queueState.InitializeAsync();
        }

        public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
