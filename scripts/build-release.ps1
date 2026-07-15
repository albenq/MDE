<#
.SYNOPSIS
    MDE Markdown Editor - Release Build Script
.DESCRIPTION
    Builds and packages the MDE Markdown Editor for distribution.
    Cleans previous builds, runs type checks, builds with electron-vite,
    and packages with electron-builder.
.PARAMETER SkipTypecheck
    Skip the TypeScript type checking step
.PARAMETER SkipClean
    Skip cleaning the release directory
.PARAMETER PortableOnly
    Only build the portable version (faster)
.PARAMETER UseMirror
    Use npmmirror.com for downloading electron-builder binaries (China-friendly)
.EXAMPLE
    .\scripts\build-release.ps1
    .\scripts\build-release.ps1 -PortableOnly -UseMirror
    .\scripts\build-release.ps1 -SkipTypecheck -UseMirror
#>

param(
    [switch]$SkipTypecheck,
    [switch]$SkipClean,
    [switch]$PortableOnly,
    [switch]$UseMirror
)

$ErrorActionPreference = "Stop"
$ProjectRoot = (Get-Item $PSCommandPath).Directory.Parent.FullName

# 国内镜像加速 (npmmirror.com)
if ($UseMirror) {
    Write-Host "  Using npmmirror mirror for binaries..." -ForegroundColor Cyan
    [Environment]::SetEnvironmentVariable("ELECTRON_BUILDER_BINARIES_MIRROR", "https://npmmirror.com/mirrors/electron-builder-binaries/", "Process")
    [Environment]::SetEnvironmentVariable("ELECTRON_MIRROR", "https://npmmirror.com/mirrors/electron/", "Process")
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  MDE Markdown Editor - Release Build" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# ============================================
# Step 1: Clean previous builds
# ============================================
if (-not $SkipClean) {
    Write-Host "[1/4] Cleaning previous builds..." -ForegroundColor Yellow
    $releaseDir = Join-Path $ProjectRoot "release"
    $outDir = Join-Path $ProjectRoot "out"

    if (Test-Path $releaseDir) {
        Remove-Item -Recurse -Force $releaseDir
        Write-Host "  Removed release/" -ForegroundColor Gray
    }
    if (Test-Path $outDir) {
        Remove-Item -Recurse -Force $outDir
        Write-Host "  Removed out/" -ForegroundColor Gray
    }
    Write-Host "  Clean complete." -ForegroundColor Green
} else {
    Write-Host "[1/4] Skipping clean (--SkipClean)" -ForegroundColor Gray
}

# ============================================
# Step 2: Type check
# ============================================
if (-not $SkipTypecheck) {
    Write-Host ""
    Write-Host "[2/4] Running TypeScript type check..." -ForegroundColor Yellow
    Push-Location $ProjectRoot
    try {
        npm run typecheck
        if ($LASTEXITCODE -ne 0) {
            throw "Type check failed with exit code $LASTEXITCODE"
        }
        Write-Host "  Type check passed." -ForegroundColor Green
    } finally {
        Pop-Location
    }
} else {
    Write-Host ""
    Write-Host "[2/4] Skipping type check (--SkipTypecheck)" -ForegroundColor Gray
}

# ============================================
# Step 3: Generate icons
# ============================================
Write-Host ""
Write-Host "[3/5] Generating application icons..." -ForegroundColor Yellow
Push-Location $ProjectRoot
try {
    npm run generate-icon
    if ($LASTEXITCODE -ne 0) {
        throw "Icon generation failed with exit code $LASTEXITCODE"
    }
    Write-Host "  Icons generated." -ForegroundColor Green
} finally {
    Pop-Location
}

# ============================================
# Step 4: Build with electron-vite
# ============================================
Write-Host ""
Write-Host "[4/5] Building with electron-vite..." -ForegroundColor Yellow
Push-Location $ProjectRoot
try {
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "Build failed with exit code $LASTEXITCODE"
    }
    Write-Host "  Build complete." -ForegroundColor Green
} finally {
    Pop-Location
}

# ============================================
# Step 5: Package with electron-builder
# ============================================
Write-Host ""
Write-Host "[5/5] Packaging with electron-builder..." -ForegroundColor Yellow
Push-Location $ProjectRoot
try {
    if ($PortableOnly) {
        Write-Host "  Building portable version only..." -ForegroundColor Gray
        npx electron-builder --win portable --x64
    } else {
        Write-Host "  Building all Windows targets..." -ForegroundColor Gray
        npx electron-builder --win --x64
    }

    if ($LASTEXITCODE -ne 0) {
        throw "Packaging failed with exit code $LASTEXITCODE"
    }
    Write-Host "  Packaging complete." -ForegroundColor Green
} finally {
    Pop-Location
}

# ============================================
# Summary
# ============================================
Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "  Build Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""

$releaseDir = Join-Path $ProjectRoot "release"
if (Test-Path $releaseDir) {
    Write-Host "Output files:" -ForegroundColor Cyan
    Get-ChildItem -Path $releaseDir -File | ForEach-Object {
        $mb = [math]::Round($_.Length / 1MB, 2)
        Write-Host "  $($_.Name) ($mb MB)" -ForegroundColor White
    }
} else {
    Write-Host "No release files found in release/" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Quick usage:" -ForegroundColor Cyan
Write-Host "  .\scripts\build-release.ps1                      # Full build" -ForegroundColor Gray
Write-Host "  .\scripts\build-release.ps1 -PortableOnly -UseMirror  # Portable + China mirror" -ForegroundColor Gray
