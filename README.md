# 🌾 Farmer Procurement Schedule and Payment Management System

A professional, full-stack MERN + AI agricultural procurement management platform designed for secure, transparent, and efficient crop procurement.

## 🎯 Project Overview
Agricultural procurement centres often suffer from overcrowding, long waiting times, and lack of synchronization between different processing stages. This system digitizes the entire lifecycle—from slot booking to final payment—ensuring that farmers, officers, and admins are perfectly synchronized in real-time.

### 🌟 The Core Principle: "Booking ≠ Token"
To prevent artificial queue inflation from absent farmers, this system implements a strict physical reporting rule:
**Book Slot** $\rightarrow$ **Acknowledgement** $\rightarrow$ **Physical Arrival** $\rightarrow$ **Officer Verification** $\rightarrow$ **Token Generation** $\rightarrow$ **Live Queue**.

---

## 🛠 Tech Stack

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React.js + Vite + Tailwind CSS | Responsive, role-based dashboards |
| **Backend** | Node.js + Express | REST API, RBAC & Business Logic |
| **Database** | MongoDB Atlas (Cloud) | Shared team database for multi-tenancy |
| **Real-time** | Socket.IO | Instant queue and procurement updates |
| **AI Service** | Python + FastAPI + Scikit-Learn | Wait-time prediction & Demand forecasting |

---

## 👥 User Roles & Hierarchy

The system implements a strict **Role-Based Access Control (RBAC)** system:

1.  **Super Admin**: Manages organizations and overall system activity.
2.  **Admin**: Manages procurement centres, assigns specialized officers, and views reports.
3.  **Procurement Officer**: Coordinates schedules and monitors centre footfall.
4.  **Reporting Officer**: Verifies physical arrival and issues the `QueueToken`.
5.  **Weighing Officer**: Records actual crop weight.
6.  **Grade Officer**: Performs quality assessment and assigns a grade.
7.  **Payment Officer**: Processes the final payment transaction.
8.  **Farmer**: Books slots, reports physically, and tracks live procurement status.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (LTS)
- **Python** (3.9+)
- **MongoDB Atlas Account** (Cloud Database)

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env # Add your MongoDB Atlas URI here
npm start
```
*Runs on `http://localhost:5000`*

### 3. AI Service Setup
```bash
cd ai-service
python -m venv venv
# Activate: .\venv\\Scripts\\activate (Windows) or source venv/bin/activate (Linux/Mac)
pip install -r requirements.txt
python app.py
```
*Runs on `http://localhost:8000`*

### 4. Frontend Setup
```bash
cd client
npm install
npm run dev
```
*Runs on `http://localhost:5173`*

---

## 📈 Procurement Workflow Pipeline

The system follows a sequential pipeline to ensure data integrity:
**Slot Booking** $\rightarrow$ **Reporting** (Token Issued) $\rightarrow$ **Weighing** $\rightarrow$ **Quality Grading** $\rightarrow$ **Payment Processing** $\rightarrow$ **Completion**.

## 🤖 AI Integration
The platform uses a **Random Forest Regressor** to provide farmers with realistic estimated waiting times based on:
- Current queue position
- Centre capacity
- Historical average processing times
- Day of week and Month (seasonality)

## 📜 License
This is a college project for educational purposes.
