using Microsoft.EntityFrameworkCore;
using Queue.API.Models;

namespace Queue.API.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Models.Queue> Queues { get; set; }
    }
}
