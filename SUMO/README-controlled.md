# Two-action SUMO experiment

[Open the interactive demo](https://manish8204-projects.radiantbrink128.chatgpt.site/#traffic)

Replay two runs of the controlled junction. To regenerate the traces run `python export_replay.py`. A queue rule limits green extension when vehicles wait on the opposing road. This experiment measures a single simulated traffic seed.

Use Python 3.12 in a fresh virtual environment in this directory. Install `python -m pip install -r requirements-controlled.txt`. On systems without an eclipse-sumo wheel, install SUMO from the official distribution, add sumo to PATH, and install the other Python requirements. Run `python smoke.py` for a 480-step check. For a longer training run, use `python -c "from train import train; train(1)"` from a scratch copy. Each training run writes training_results.json and dqn_model.pth in the working directory.

The new controlled.sumocfg uses a four-arm junction and four through movements. Action zero opens north and south. Action one opens east and west. The three-second yellow interval separates the green phases. This synthetic example replaces the inactive intersection for Python training. Original network files remain untouched. Queue and waiting time are simulation observations. No real-world reduction or performance advantage has been established. Do not reuse weights from the old network with the new state.
