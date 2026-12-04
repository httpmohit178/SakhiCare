# SakhiCare (MERN + Socket.IO) — Complete GitHub Guide

Follow this guide to safely push your `frontend/` + `backend/` MERN project to GitHub without leaking API keys (`GEMINI_API_KEY`, `JWT_SECRET`, `MONGODB_URI`) or heavy `node_modules/` folders.

GitHub automatically renders the root `README.md` at the top of the repository page. This project README links to setup, deployment, technical, and interview documentation so reviewers can navigate from the repository landing page to a working demo.

---

## Step 1: Verify Git Is Installed & Configured
Open PowerShell in `C:\Users\Mohit\OneDrive\Desktop\Project 2` and run:
```powershell
git --version
git config --global user.name "Your Full Name"
git config --global user.email "your-email@example.com"
```
If `git` is not installed, download it from `https://git-scm.com/download/win`.

---

## Step 2: Security Check Before Staging Files
Your `.gitignore` is already configured to exclude:
- `backend/node_modules/` and `frontend/node_modules/`
- `backend/.env` and `.env` (protects `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`)
- `backend/data/` (local JSON database runtime file)
- `frontend/dist/` (generated Vite build output)
- `.env` and `backend/.env` (credentials)

**Double-check before committing:** Never remove `.env` rules from `.gitignore` and never paste secrets directly into source files. Share `backend/.env.example` (blank values only) in the repo instead.

---

## Step 3: Create an Empty Repository on GitHub
1. Log in to **https://github.com** and click **New repository** (`+` -> **New repository**).
2. Repository name: `sakhicare-mern` (or your chosen name).
3. Choose **Public** (great for your resume/portfolio) or **Private**.
4. **Do NOT** check *Add a README file* or *.gitignore* (your workspace already has them).
5. Click **Create repository** and copy the HTTPS URL:
   `https://github.com/<your-username>/sakhicare-mern.git`

---

## Step 4: Initialize, Commit & Push to `main`
Run these exact commands in PowerShell inside `C:\Users\Mohit\OneDrive\Desktop\Project 2`:
```powershell
git init
git status
git add .
git commit -m "feat: SakhiCare MERN + Socket.IO, Arogya AI, Gated Messenger & Luxury UI"
git branch -M main
git remote add origin https://github.com/<your-username>/sakhicare-mern.git
git push -u origin main
```
*(When prompted on Windows, sign in via GitHub Browser Popup / Git Credential Manager.)*

---

## Step 5: Daily Workflow When Making Updates
Whenever you edit code or upgrade features:
```powershell
# 1. Verify tests & build pass before pushing
npm run build
npm test

# 2. Stage, commit, and push updates
git status
git add .
git commit -m "feat: improve UI animations and messenger tests"
git push
```

### Feature Branch Workflow (Recommended for Team / Major Projects)
```powershell
git checkout -b feature/ui-polish
# ...make changes and run npm test...
git add .
git commit -m "feat: add interactive animations"
git push -u origin feature/ui-polish
# Open a Pull Request on GitHub -> Merge into main
```

---

## Step 6: Useful Repository Commands & Troubleshooting

| Issue | Fix Command / Solution |
| --- | --- |
| `remote origin already exists` | Run `git remote set-url origin https://github.com/<your-username>/sakhicare-mern.git` |
| `rejected (non-fast-forward)` | Run `git pull --rebase origin main` then `git push -u origin main` |
| Accidentally staged `node_modules/` | Ensure `.gitignore` lists `node_modules/`, then run `git rm -r --cached backend/node_modules frontend/node_modules` |
| Undo unstaged edits to one file | Run `git checkout -- <file-path>` |
| Check commit history | Run `git log --oneline -n 10` |

---

## Step 7: Polished GitHub Repo Setup Checklist (For Recruiters)
- Pin `sakhicare-mern` to your GitHub Profile (`Customize your pins`).
- Add repository **Topics** in GitHub About panel: `mern-stack`, `react`, `nodejs`, `express`, `mongodb`, `socket-io`, `gemini-api`, `healthcare`.
- Add your live **Render / Vercel deployment link** in the GitHub About **Website** field.
- Keep the root `README.md`, `SETUP_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `INTERVIEW_GUIDE.md`, `INTERVIEW_QUESTION_BANK.md`, `PROJECT_TECHNICAL_GUIDE.md`, and printable PDF committed so reviewers can understand and run the project.
- The README's demo credentials are intentionally for local demonstration. Rotate or remove them before exposing a public deployment.
- GitHub Actions runs the production build and backend integration suite for pushes and pull requests targeting `main`.
