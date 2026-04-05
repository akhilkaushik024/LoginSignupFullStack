using System.Security.Cryptography;
using System.Text;

namespace Authservice.Services
{
    public class AesService
    {
        private readonly byte[] key;
        private readonly byte[] iv;

        public AesService(IConfiguration config)
        {
            key = Encoding.UTF8.GetBytes(config["AES:Key"]!);
            iv = Encoding.UTF8.GetBytes(config["AES:IV"]!);
        }

        public string Encrypt(string plainText)
        {
            using var aes = Aes.Create();
            aes.Key = key;
            aes.IV = iv;

            using var encryptor = aes.CreateEncryptor();
            var bytes = Encoding.UTF8.GetBytes(plainText);
            return Convert.ToBase64String(
                encryptor.TransformFinalBlock(bytes, 0, bytes.Length)
            );
        }

        public string Decrypt(string cipherText)
        {
            using var aes = Aes.Create();
            aes.Key = key;
            aes.IV = iv;

            using var decryptor = aes.CreateDecryptor();
            var bytes = Convert.FromBase64String(cipherText);
            return Encoding.UTF8.GetString(
                decryptor.TransformFinalBlock(bytes, 0, bytes.Length)
            );
        }

       
        public string SafeDecrypt(string input)
        {
            try
            {
                return Decrypt(input);
            }
            catch
            {
       
                return input;
            }
        }
    }
}
