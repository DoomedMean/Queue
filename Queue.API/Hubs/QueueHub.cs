using Microsoft.AspNetCore.SignalR;
using Queue.API.Services;

namespace Queue.API.Hubs
{
    public class QueueHub : Hub
    {
        private readonly QueueStateService _state;

        public QueueHub(QueueStateService state)
        {
            _state = state;
        }

        public override async Task OnConnectedAsync()
        {
            var payload = _state.GetState();
            await Clients.Caller.SendAsync("QueueUpdate", payload);
            await base.OnConnectedAsync();
        }

        // ── AddQueue ────────────────────────────────────────────────────────
        public async Task AddQueue(string queueNumber, string serviceName)
        {
            await _state.AddQueueAsync(queueNumber, serviceName);
            await BroadcastUpdate();
        }

        // ── CallNext ────────────────────────────────────────────────────────
        public async Task CallNext(string counterName, string serviceName)
        {
            var called = await _state.CallNextAsync(counterName, serviceName);
            if (called is not null)
                await Clients.All.SendAsync("QueueCalled", called);
            await BroadcastUpdate();
        }

        // ── CallSpecific ────────────────────────────────────────────────────
        public async Task CallSpecific(string queueNumber, string counterName, string serviceName)
        {
            var called = await _state.CallSpecificAsync(queueNumber, counterName, serviceName);
            if (called is not null)
                await Clients.All.SendAsync("QueueCalled", called);
            await BroadcastUpdate();
        }

        // ── CompleteQueue ───────────────────────────────────────────────────
        public async Task CompleteQueue(string queueNumber, string counterName)
        {
            await _state.CompleteQueueAsync(queueNumber, counterName);
            await BroadcastUpdate();
        }

        // ── SkipQueue ───────────────────────────────────────────────────────
        public async Task SkipQueue(string queueNumber)
        {
            await _state.SkipQueueAsync(queueNumber);
            await BroadcastUpdate();
        }

        // ── Announcement ────────────────────────────────────────────────────
        public async Task SendAnnouncement(string message)
        {
            await Clients.All.SendAsync("Announcement", message);
        }

        // ── Helper ──────────────────────────────────────────────────────────
        private async Task BroadcastUpdate()
        {
            var payload = _state.GetState();
            await Clients.All.SendAsync("QueueUpdate", payload);
        }
    }
}

