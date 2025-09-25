# 🏢 Personnel Tracking System (PersonelTakipSolution)

A full-stack personnel tracking application built with **ASP.NET Core 8 (Backend)**, **React + TypeScript (Frontend)**, and **PostgreSQL**.  
It provides secure **JWT authentication**, role-based authorization (Admin/Employee), and complete CRUD operations for personnel and work records.

---

## ✨ Features
- 🔐 Secure login with **JWT authentication** and refresh token logic  
- 👥 **Role-based authorization** (Admin and Employee)  
- 🧾 Full **CRUD** for personnel and work items  
- ⏱ Employee **check-in / check-out** tracking  
- 📑 Clean architecture with RESTful API  
- 💅 Modern responsive UI built with **Tailwind CSS**

---

## 🛠 Tech Stack
- **Backend:** .NET 8, ASP.NET Core, Entity Framework Core, Identity  
- **Frontend:** React, TypeScript, Vite, Tailwind CSS  
- **Database:** PostgreSQL  
- **Other tools:** JWT, DBeaver, Git/GitHub

---

## ⚙️ Installation & Local Setup

### Requirements
- .NET 8 SDK  
- Node.js 18+  
- PostgreSQL 14+

### 1️⃣ Backend Configuration
Create a file: `PersonelTakipAPI/appsettings.Development.json` (this file is **not tracked** by git for security):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=personel_db;Username=postgres;Password=<your_postgres_password>"
  },
  "Jwt": {
    "Key": "<your_jwt_secret_key>",
    "Issuer": "PersonelTakipAPI",
    "Audience": "PersonelTakipAPI"
  }
}


2️⃣ Database & API

Open a terminal in the PersonelTakipAPI folder:

dotnet ef database update
dotnet run


The backend will listen on: http://localhost:5286

3️⃣ Frontend

In a second terminal:

cd frontend
npm install
npm run dev


Open your browser at http://localhost:5173

The API base URL is set inside frontend/src/services/http.ts
(for local dev, make sure it points to http://localhost:5286).

...
The API base URL is set inside `frontend/src/services/http.ts`  
(for local development, make sure it points to `http://localhost:5286`).

---

## 🔑 Default Admin Account
For the first login, use the pre-configured administrator account:

- **Email:** admin@demo.com
- **Password:** Admin123!

After logging in, you can change this password or create additional admin/employee accounts from the web interface.

---


## 📸 Screenshots

Here are some screenshots of the application in action:

### Personnel Management Page
![Personnel Page](screenshots/personnelPage.png)

### Profile Page
![Profile Page](screenshots/profilePage.png)

### Work List Page
![Work List Page](screenshots/WorkListPage.png)



📸 Screenshots

🤝 Contributing

Contributions, issues and feature requests are welcome.
Feel free to fork the repo and open a pull request.

📜 License

MIT License
