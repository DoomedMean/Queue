namespace Queue.API.Dtos
{
    public class QueueCalledPayload
    {
        public string QueueNumber { get; set; } = null!;
        public string CounterName { get; set; } = null!;
        public string ServiceName { get; set; } = null!;
    }

    public class QueueUpdatePayload
    {
        public List<QueueServingItem> ServingList { get; set; } = [];
        public List<QueueWaitingItem> WaitingList { get; set; } = [];
    }

    public class QueueServingItem
    {
        public string QueueNumber { get; set; } = null!;
        public string CounterName { get; set; } = null!;
        public string ServiceName { get; set; } = null!;
        public string CalledAt { get; set; } = null!;
    }

    public class QueueWaitingItem
    {
        public string QueueNumber { get; set; } = null!;
        public string ServiceName { get; set; } = null!;
        public string RegisteredAt { get; set; } = null!;
    }
}
