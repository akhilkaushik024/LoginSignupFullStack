using Microsoft.EntityFrameworkCore;
using Authservice.Models;

namespace Authservice.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        public DbSet<Notice> Notices { get; set; }

        public DbSet<RefreshSession> RefreshSessions { get; set; }
    }
}