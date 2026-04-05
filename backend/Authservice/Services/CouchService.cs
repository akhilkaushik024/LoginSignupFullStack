using Authservice.Models;
using Microsoft.Extensions.Configuration;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Authservice.Services
{
    public class CouchDbService
    {
        private readonly HttpClient _http;
        private readonly string _dbUrl;

        public CouchDbService(IConfiguration config)
        {
            var baseUrl = config["CouchDB:Url"];
            var dbName = config["CouchDB:UsersDatabase"];
            var username = config["CouchDB:Username"];
            var password = config["CouchDB:Password"];

            _dbUrl = $"{baseUrl}/{dbName}";
            _http = new HttpClient();

            var auth = Convert.ToBase64String(
                Encoding.UTF8.GetBytes($"{username}:{password}")
            );

            _http.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", auth);
        }


      
        public async Task CreateUserAsync(User user)
        {
            user.Id = user.Email;
            user.Rev = null;

            var json = JsonSerializer.Serialize(user,
                new JsonSerializerOptions
                {
                    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
                });

            var response = await _http.PutAsync(
                $"{_dbUrl}/{user.Id}",
                new StringContent(json, Encoding.UTF8, "application/json")
            );

            if (!response.IsSuccessStatusCode)
                throw new Exception(await response.Content.ReadAsStringAsync());
        }


      
        public async Task<User?> GetUserByEmailAsync(string email)
        {
            var res = await _http.GetAsync($"{_dbUrl}/{email}");
            if (!res.IsSuccessStatusCode) return null;

            var json = await res.Content.ReadAsStringAsync();
            return JsonSerializer.Deserialize<User>(json);
        }


       
        public async Task<List<User>> GetAllUsersAsync()
        {
            var response = await _http.GetAsync(
                $"{_dbUrl}/_all_docs?include_docs=true"
            );

            if (!response.IsSuccessStatusCode)
            {
                var err = await response.Content.ReadAsStringAsync();
                throw new Exception($"CouchDB error: {err}");
            }

            var json = await response.Content.ReadAsStringAsync();

            using var doc = JsonDocument.Parse(json);
            var rows = doc.RootElement.GetProperty("rows");

            var users = new List<User>();

            foreach (var row in rows.EnumerateArray())
            {
                if (row.TryGetProperty("doc", out var userDoc))
                {
                    var user = JsonSerializer.Deserialize<User>(
                        userDoc.GetRawText()
                    );

                    if (user != null)
                        users.Add(user);
                }
            }

            return users;
        }


        
        public async Task UpdateUserAsync(User user)
        {
            if (string.IsNullOrEmpty(user.Rev))
                throw new Exception("_rev missing");

            var json = JsonSerializer.Serialize(user);

            var res = await _http.PutAsync(
                $"{_dbUrl}/{user.Id}",
                new StringContent(json, Encoding.UTF8, "application/json")
            );

            if (!res.IsSuccessStatusCode)
                throw new Exception(await res.Content.ReadAsStringAsync());
        }


     
        public async Task ClearAllSessionsAsync()
        {
            var users = await GetAllUsersAsync();

            foreach (var user in users)
            {
                user.IsLoggedIn = false;
                user.SessionId = null;

                await UpdateUserAsync(user);
            }
        }
      
    }
}
  