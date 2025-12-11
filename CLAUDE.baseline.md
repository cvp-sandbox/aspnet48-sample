# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an Event Registration System built with ASP.NET MVC 5 (.NET Framework 4.8), using SQLite for data storage and Dapper for data access. The application implements a custom ASP.NET Identity provider for SQLite-based authentication with role-based access control.

## Build and Run Commands

### Build the Solution
```bash
# Restore NuGet packages
cd src
nuget restore EventManagement.sln

# Build the solution using MSBuild
msbuild EventManagement.sln /p:Configuration=Release
```

### Run in Development
The application is designed to run in IIS Express. Open the solution in Visual Studio and press F5, or configure IIS Express to host the application at `https://localhost:44372/`.

### Database Configuration
- The database path is configured via the `.env` file in `src/EventRegistrationSystem/.env`
- Default path: `DatabasePath=C:\Users\...\aspnet48-sample\_db\EventRegistration.db`
- The database is automatically created on first run if it doesn't exist
- Connection string template in Web.config: `Data Source={DbFile};Version=3;`

## Architecture Overview

### Technology Stack
- **Framework**: .NET Framework 4.8
- **Web Framework**: ASP.NET MVC 5.3.0
- **Database**: SQLite
- **Data Access**: Dapper 2.1.66 (micro-ORM, no Entity Framework)
- **Authentication**: ASP.NET Identity 2.2.4 with custom SQLite implementation
- **Dependency Injection**: Unity 5.11.1
- **Frontend**: Bootstrap 5.3.3, jQuery 3.7.1

### Key Architectural Patterns

1. **Repository Pattern**: All data access is abstracted through repository interfaces
   - `IEventRepository`, `IRegistrationRepository`, `IRoleRepository`
   - Implementations use Dapper for SQL execution
   - Located in `src/EventRegistrationSystem/Repositories/`

2. **Custom ASP.NET Identity with SQLite**:
   - `SqliteUserStore` implements ASP.NET Identity interfaces (`IUserStore`, `IUserPasswordStore`, etc.)
   - Uses Dapper instead of Entity Framework
   - Located in `src/EventRegistrationSystem/Identity/SqliteUserStore.cs`

3. **Role-Based Authorization**:
   - Three roles: `Admin`, `Organizer`, `User`
   - Custom `AuthorizeRolesAttribute` for controller/action-level authorization
   - First registered user automatically becomes Admin
   - Roles stored in custom `Roles` and `UserRoles` tables (not ASP.NET Identity's default tables)

4. **Dependency Injection**:
   - Unity container configured in `App_Start/DependencyConfig.cs`
   - All controllers and repositories registered with Unity
   - OWIN context integration for `IAuthenticationManager`

### Database Schema

The application uses a single SQLite database with these main tables:
- **ASP.NET Identity**: `AspNetUsers`, `AspNetUserLogins`, `AspNetUserClaims`
- **Custom Role Management**: `Roles`, `UserRoles` (separate from Identity's default role system)
- **Application Data**: `Events`, `Registrations`

Database initialization happens automatically via the custom `SqliteUserStore` on first access.

### Project Structure

```
src/EventRegistrationSystem/
├── App_Start/              # MVC configuration (routing, DI, auth)
├── Attributes/             # Custom authorization attributes
├── Authorization/          # Auth models and role constants
├── Controllers/            # MVC controllers
│   ├── AccountController.cs    # Registration, login, logout
│   ├── EventController.cs      # Event CRUD and registration
│   ├── AdminController.cs      # User and role management
│   ├── ManageController.cs     # User profile management
│   └── HomeController.cs       # Public pages
├── Data/                   # Database configuration
│   └── DatabaseConfig.cs       # Connection factory using .env override
├── Identity/               # Custom ASP.NET Identity implementation
│   └── SqliteUserStore.cs      # SQLite-based user store with Dapper
├── Models/                 # View models and domain models
│   ├── EventModels.cs          # Event, Registration entities
│   ├── IdentityModels.cs       # ApplicationUser
│   └── *ViewModels.cs          # View-specific models
├── Repositories/           # Data access layer
│   ├── EventRepository.cs
│   ├── RegistrationRepository.cs
│   ├── RoleRepository.cs
│   └── RepositoryInterfaces.cs
├── Utils/                  # Utility classes
│   └── DotEnvReader.cs         # .env file parser
└── Views/                  # Razor views
```

## Important Implementation Details

### Environment Configuration
- The application uses a custom `.env` file loader in `Global.asax.cs`
- `.env` values override `Web.config` appSettings
- Database path is read from `DatabasePath` appSetting with `.env` override

### Authentication Flow
1. OWIN middleware configured in `Startup.Auth.cs`
2. Cookie-based authentication with `SecurityStampValidator`
3. `ApplicationUserManager` and `ApplicationSignInManager` created per OWIN context
4. Custom `SqliteUserStore` handles all database operations for users

### Authorization Strategy
- **Public**: Home pages, login, registration (no `[Authorize]`)
- **User**: Event browsing, registration management (requires `[Authorize]`)
- **Organizer**: Event creation, edit/delete own events (requires `[AuthorizeRoles(Roles.Organizer)]`)
- **Admin**: Manage all events, user management, role assignment (requires `[AuthorizeRoles(Roles.Admin)]`)

### Event Registration Business Rules
- Events with `MaxAttendees = 0` have unlimited capacity
- Users cannot register for the same event twice
- Registration count is checked before allowing new registrations
- Only event creator or Admin can edit/delete events
- At least one Admin must exist in the system (enforced when removing roles)

## Functional Requirements Reference

See `BDD_REQUIREMENTS.md` for complete Gherkin-formatted requirements covering:
- User registration and authentication
- Event browsing and registration
- Event creation, editing, deletion
- Registration management (register, cancel)
- User administration and role management
- Password management

## Data Access Patterns

### Using Repositories
```csharp
// Example from EventController
public class EventController : Controller
{
    private readonly IEventRepository _eventRepository;
    private readonly IRegistrationRepository _registrationRepository;

    // Dependencies injected via Unity
    public EventController(
        IEventRepository eventRepository,
        IRegistrationRepository registrationRepository)
    {
        _eventRepository = eventRepository;
        _registrationRepository = registrationRepository;
    }
}
```

### Database Connection
All repositories use `DatabaseConfig.GetConnection()` which:
1. Reads connection string from Web.config
2. Substitutes `{DbFile}` with value from `DatabasePath` appSetting
3. Returns a new `SQLiteConnection` instance
4. Should be wrapped in `using` statement for proper disposal

## Critical Notes for Development

1. **No Entity Framework**: This project uses Dapper exclusively. Do not introduce EF dependencies.

2. **Custom Identity Implementation**: The `SqliteUserStore` is a complete custom implementation. Do not attempt to use Entity Framework-based Identity stores.

3. **Role Management**: Roles are managed via custom `Roles` and `UserRoles` tables, not the standard ASP.NET Identity role tables. Use `IRoleRepository` for all role operations.

4. **First User is Admin**: The registration logic automatically assigns the Admin role to the first user in the system. This is implemented in `AccountController.Register`.

5. **.env Override**: Always check the `.env` file for database path overrides before troubleshooting connection issues.

6. **Unity DI**: All controllers must be registered in `DependencyConfig.RegisterDependencies()` for dependency injection to work.

7. **CSRF Protection**: All POST actions must include `[ValidateAntiForgeryToken]` and views must include `@Html.AntiForgeryToken()`.

## Technical Debt and Constraints

- Built on .NET Framework 4.8 (not .NET Core/.NET 5+)
- SQLite is suitable for low-to-medium traffic; not designed for high-scale deployments
- No automated test suite currently implemented
- Database schema is initialized programmatically (no migrations framework)
