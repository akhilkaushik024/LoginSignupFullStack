using Authservice.Data;
using Authservice.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Authservice.Controllers
{
    [ApiController]
    [Route("api/analytics")]
    public class AnalyticsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AnalyticsController(AppDbContext context)
        {
            _context = context;
        }

     
        [HttpGet("notices-per-day")]
        public async Task<IActionResult> NoticesPerDay()
        {
            var data = await _context.Notices
                .GroupBy(n => n.CreatedAt.Date)
                .Select(g => new NoticeAnalyticsDto
                {
                    Date = g.Key,
                    Count = g.Count()
                })
                .OrderBy(x => x.Date)
                .ToListAsync();

            return Ok(data);
        }
    }
}
