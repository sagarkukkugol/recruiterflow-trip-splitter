# Submitting to GitHub (Windows PowerShell)

Target: https://github.com/snehasomashekar333-byte/recruiterflow-trip-splitter (public, branch `main`).

## 1. Create the empty repository
1. Sign in at github.com as **snehasomashekar333-byte**.
2. Go to https://github.com/new and set the name to `recruiterflow-trip-splitter`, with visibility **Public**.
3. **Do not** add a README, .gitignore or licence (the project already has them). Click **Create repository**.

## 2. Unzip and check it runs
```powershell
cd $HOME\Desktop                      # or wherever you saved the zip
Expand-Archive .\recruiterflow-trip-splitter.zip -DestinationPath .
cd .\recruiterflow-trip-splitter
node -v                               # needs v20.19+ or v22.12+
npm install
npm run test; npm run typecheck; npm run lint; npm run build
npm run dev                           # open http://localhost:5173, Ctrl+C to stop
```

## 3. Push
First, check for existing Git setup so you don't overwrite anything:
```powershell
git status          # "not a git repository" is expected for a fresh unzip
git remote -v       # should print nothing
```
If `git status` shows an existing repo with a remote, stop and check before continuing.

```powershell
git init
git add .
git status          # confirm node_modules and dist are NOT listed
git commit -m "Complete Trip Splitter frontend assignment"
git branch -M main
git remote add origin https://github.com/snehasomashekar333-byte/recruiterflow-trip-splitter.git
git push -u origin main
```
On first push, Windows opens the Git Credential Manager browser sign-in. Use that. Never paste a password or token anywhere else. If Git asks for your name or email first:
```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## 4. Verify
```powershell
git remote -v                # origin -> .../recruiterflow-trip-splitter.git
git log --oneline -1         # your commit
git status                   # "Your branch is up to date with 'origin/main'"
```
Then open the repository URL in a browser. You should see `src/`, `README.md`, `INTERVIEW_PREPARATION.md` and `package.json`, and no `node_modules`.

Before you submit, edit the **AI usage** section of README.md so it describes what you actually did. Then commit and push again:
```powershell
git add README.md; git commit -m "Update AI usage note"; git push
```
