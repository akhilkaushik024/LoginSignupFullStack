using Authservice.Models;
using System.Net.Http.Json;

namespace Authservice.Services
{
    public class NoticeDbService
    {
        private readonly HttpClient _http;
        private readonly string _dbUrl = "http://localhost:5984/notices";

        public NoticeDbService(HttpClient http)
        {
            _http = http;
        }

        public async Task SaveAsync(Notice notice)
        {
            await _http.PostAsJsonAsync(_dbUrl, notice);
        }

        public async Task<List<Notice>> GetLatestAsync(int limit = 10)
        {
            var response = await _http.GetFromJsonAsync<CouchResponse>(
                $"{_dbUrl}/_all_docs?include_docs=true"
            );

            return response!.Rows
                .Select(r => r.Doc!)
                .OrderByDescending(n => n.CreatedAt)
                .Take(limit)
                .ToList();
        }
    }

    public class CouchResponse
    {
        public List<Row> Rows { get; set; } = [];
    }

    public class Row
    {
        public Notice? Doc { get; set; }
    }
}
