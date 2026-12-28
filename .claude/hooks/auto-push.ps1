$p = $env:CLAUDE_FILE_PATH
if (-not $p -or -not (Test-Path $p)) { exit 0 }
if ($p -match '\.env|settings\.local\.json') { exit 0 }
git add $p
git diff --cached --quiet; if ($LASTEXITCODE -eq 0) { exit 0 }
git commit -m "chore: update $p"
git push -u origin HEAD
