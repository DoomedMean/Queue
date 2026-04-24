namespace Queue.API.Shared
{
    public class AppEnum
    {
        public enum ServiceType
        {
            Teller = 1,
            CustomerService = 2,
            Kredit = 3,
            Investasi = 4,
            PriorityBanking = 5,
            TradeFinance = 6,
            SafeDepositBox = 7,
        }

        public enum ServiceStatus
        {
            Waiting = 1,
            Serving = 2,
            Completed = 3,
            Skipped = 4,
        }

        public static string GetPrefix(string serviceName) => serviceName switch
        {
            nameof(ServiceType.Teller)          => "A",
            nameof(ServiceType.CustomerService) => "C",
            nameof(ServiceType.Kredit)          => "K",
            nameof(ServiceType.Investasi)        => "I",
            nameof(ServiceType.PriorityBanking) => "P",
            nameof(ServiceType.TradeFinance)    => "F",
            nameof(ServiceType.SafeDepositBox)  => "S",
            _                                   => "X",
        };

        public static string FormatTicket(string serviceName, int queueNumber)
            => $"{GetPrefix(serviceName)}{queueNumber:D3}";
    }
}
