using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.DTOs;

public record UserInfo(
    Guid Id,
    string Name,
    string Email,
    string Role
);

public record AuthResponse(
    string Token,
    UserInfo User
);

public class LoginRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class RegisterRequest
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string Password { get; set; } = string.Empty;
}
