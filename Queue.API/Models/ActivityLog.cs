using System.Text;

namespace Queue.API.Models
{
    public class ActivityLog
    {
        public Guid Id { get; set; }
        public string QueueNumber { get; set; }
        public string ServiceName { get; set; }
        public string CounterName { get; set; }
        public string ActivityType { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
    }
}
