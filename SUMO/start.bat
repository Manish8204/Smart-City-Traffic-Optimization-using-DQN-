@echo off
echo ============================================================
echo SMART CITY TRAFFIC OPTIMIZATION SYSTEM
echo Quick Start Script
echo ============================================================
echo.

echo [1/3] Testing System...
python demo.py
if errorlevel 1 (
    echo.
    echo ERROR: System test failed!
    echo Please check SUMO installation and Python dependencies.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo System test passed! Choose an option:
echo ============================================================
echo.
echo 1. Train DQN Agent (100 episodes, ~30-60 minutes)
echo 2. Run Web Dashboard (requires trained model)
echo 3. Quick Train (10 episodes, ~5 minutes)
echo 4. Exit
echo.
set /p choice="Enter your choice (1-4): "

if "%choice%"=="1" (
    echo.
    echo Starting full training...
    python train.py
    echo.
    echo Training complete! Model saved as dqn_model.pth
    echo Now you can run the web dashboard.
    pause
)

if "%choice%"=="2" (
    echo.
    echo Starting web dashboard...
    echo Open your browser to: http://localhost:5000
    echo Press Ctrl+C to stop the server
    python app.py
)

if "%choice%"=="3" (
    echo.
    echo Starting quick training (10 episodes)...
    echo Note: Edit train.py to change episodes=10
    python train.py
    pause
)

if "%choice%"=="4" (
    exit
)

echo.
echo Invalid choice!
pause
