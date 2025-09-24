using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using PersonelTakipAPI.Data;
using PersonelTakipAPI.Domain;

var builder = WebApplication.CreateBuilder(args);

// DB
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// Identity (roller aktif)
builder.Services.AddIdentity<AppUser, IdentityRole>(opt =>
{
    opt.User.AllowedUserNameCharacters =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._@+";
    opt.User.RequireUniqueEmail = true;
    // şifre/lockout politikalarını burada ayarlayabilirsin
})
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders();

// JWT
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(opt =>
{
    opt.TokenValidationParameters = new()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
    };
});
builder.Services.AddAuthorization();

// JSON (camel/pascal farketmesin)
builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
    });

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "PersonelTakipAPI", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Sadece JWT token'ı girin (Bearer yazmayın).",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
            Array.Empty<string>()
        }
    });
});

// CORS (localhost izinli)
builder.Services.AddCors(options =>
{
    options.AddPolicy("fe", policy =>
    {
        policy.SetIsOriginAllowed(origin =>
        {
            try { var u = new Uri(origin); return u.Host == "localhost" || u.Host == "127.0.0.1"; }
            catch { return false; }
        })
        .AllowAnyHeader()
        .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();

// SIRA: Routing → CORS → Auth → Map
app.UseRouting();
app.UseCors("fe");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// ======= ROL + ADMİN SEED (DÜZELTİLDİ) =======
using (var scope = app.Services.CreateScope())
{
    var um = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
    var rm = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

    // 🔴 BURASI "Admin" ve "Employee" olmalı (daha önce "User" yazdığı için hata aldın)
    foreach (var r in new[] { "Admin", "Employee" })
        if (!await rm.RoleExistsAsync(r))
            await rm.CreateAsync(new IdentityRole(r));

    // Varsayılan admin
    var email = "admin@demo.com".Trim().ToLowerInvariant();
    var admin = await um.FindByEmailAsync(email);
    if (admin == null)
    {
        admin = new AppUser
        {
            UserName = email,       // username = email
            Email = email,
            EmailConfirmed = true,
            FullName = "Sistem Yöneticisi",
            LockoutEnabled = false
        };
        var res = await um.CreateAsync(admin, "Admin123!");
        if (!res.Succeeded)
            throw new Exception(string.Join(", ", res.Errors.Select(e => e.Description)));

        await um.AddToRoleAsync(admin, "Admin");
    }

    await um.SetLockoutEnabledAsync(admin, false);
    await um.SetLockoutEndDateAsync(admin, null);
}
// ==============================================

app.Run();
