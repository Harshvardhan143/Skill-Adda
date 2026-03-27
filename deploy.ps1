Write-Host "Starting Next.js Build for AWS Lambda..." -ForegroundColor Green

Write-Host "Running OpenNext build..." -ForegroundColor Cyan
npx open-next build

if ($LASTEXITCODE -ne 0) {
    Write-Host "OpenNext build failed!" -ForegroundColor Red
    exit 1
}

Write-Host "Deploying to AWS via Serverless Framework..." -ForegroundColor Cyan
# Run the globally installed serverless command
serverless deploy

if ($LASTEXITCODE -ne 0) {
    Write-Host "Serverless deployment failed!" -ForegroundColor Red
    exit 1
}

Write-Host "Successfully deployed to AWS Lambda!" -ForegroundColor Green
