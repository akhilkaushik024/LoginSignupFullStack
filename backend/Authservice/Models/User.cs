using System.Text.Json.Serialization;

namespace Authservice.Models
{
    public class User
    {
        [JsonPropertyName("_id")]
        public string Id { get; set; } = string.Empty;

        [JsonPropertyName("_rev")]
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? Rev { get; set; }

        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string Password { get; set; } = string.Empty;

        public string Role { get; set; } = "user";
        public bool IsApproved { get; set; }

        public bool IsLoggedIn { get; set; }

        public string? SessionId { get; set; }

        // ✅ NEW: DEVICE BINDING
        public string? DeviceId { get; set; }

        public string? ActiveTabId { get; set; }
    }
}