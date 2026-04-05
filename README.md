# Login & Signup Full Stack Application

A comprehensive, full-stack Login and Signup application featuring a robust backend infrastructure and a modern, responsive frontend.

## ✨ Features

- **Secure Authentication:** Robust login and signup flow with secure password handling.
- **Multi-Tab Control:** Automatically syncs authentication state across multiple browser tabs to provide a seamless user experience.
- **Multi-Browser Control:** Designed to handle sessions securely and consistently even when accessed from different browsers.
- **Scalable Architecture:** Structured for high performance, maintainability, and easy addition of new features.

## 🛠️ Technology Stack

- **Frontend:** Angular
- **Backend:** C# / .NET (ASP.NET Core Web API)

## 🚀 Getting Started

Follow these instructions to set up the project on your local machine for development and testing purposes.

### Prerequisites

- [Node.js](https://nodejs.org/) (for the Angular frontend)
- [Angular CLI](https://angular.io/cli) (`npm install -g @angular/cli`)
- [.NET SDK](https://dotnet.microsoft.com/download) (for the C# backend)

### 1. Backend Setup (.NET)

1. Navigate to the backend directory:
   ```bash
   cd backend/Authservice
   ```
2. Restore the necessary .NET dependencies:
   ```bash
   dotnet restore
   ```
3. Run the backend application:
   ```bash
   dotnet run
   ```
*The API should now be running locally.*

### 2. Frontend Setup (Angular)

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install the necessary Node dependencies:
   ```bash
   npm install
   ```
3. Start the Angular development server:
   ```bash
   ng serve
   ```
4. Open your browser and navigate to `http://localhost:4200/`.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

---
*Built with ❤️ by [akhilkaushik024](https://github.com/akhilkaushik024)*
