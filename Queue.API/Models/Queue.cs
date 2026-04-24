namespace Queue.API.Models
{
    public class Queue
    {
        public int Id { get; set; }
        public DateTimeOffset Date { get; set; }
        public string ServiceName { get; set; } = null!;
        public int ServiceType { get; set; }
        public int QueueNumber { get; set; }
        /// <summary>Format tiket: [prefix][3 digit], contoh A012</summary>
        public string TicketNumber { get; set; } = null!;
        public string? CounterName { get; set; }
        public string ServiceStatus { get; set; } = null!;
        public DateTimeOffset RegisteredAt { get; set; }
        public DateTimeOffset? CalledAt { get; set; }
    }
}
