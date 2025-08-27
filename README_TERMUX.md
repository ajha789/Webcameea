# Running the AI Code Assistant on Termux

These instructions describe how to set up and run the AI Code Assistant project on an Android device using the [Termux](https://termux.com/) terminal emulator.  Termux provides a Linux environment on your phone and allows you to install Node.js and other tooling required by the project.

## Prerequisites

1. **Install Termux** from the Google Play Store or F‑Droid.
2. **Ensure you have a working internet connection** to download dependencies.

## Step‑by‑Step Setup

1. **Update package indexes and install Node.js:**

   ```sh
   pkg update
   pkg install nodejs
   ```

   This installs the latest Node.js and `npm` available in Termux.

2. **Transfer the project onto your phone.**  You can download the ZIP file directly on the device or copy it from your computer.  Assume the file is named `AICodeWeb-modified.zip` and stored in your home directory.

3. **Unzip the project:**

   ```sh
   apt install unzip   # install unzip if not already present
   unzip AICodeWeb-modified.zip
   cd AICodeWeb
   ```

4. **Install dependencies:**

   ```sh
   npm install
   ```

   This command may take a few minutes as it downloads all required packages.

5. **Configure your Gemini API key (optional).**  The server attempts to read `GEMINI_API_KEY` from the environment.  By default it falls back to the built‑in key provided in the source code.  To supply your own key at runtime, set the variable before starting the server:

   ```sh
   export GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"
   ```

6. **Build the client and server:**  For production use (faster startup and smaller footprint) run:

   ```sh
   npm run build
   ```

   This bundles the client into static files and compiles the server into the `dist` directory.

7. **Start the server:**

   ```sh
   npm start
   ```

   The API and client will be served on port `5000` by default.  Visit `http://localhost:5000` in your mobile browser to use the AI assistant.

8. **Development mode:**  If you want automatic reloads while editing source files, you can run:

   ```sh
   npm run dev
   ```

   This runs the Express server with Vite in development mode.  Note that development mode consumes more resources and may feel slower on mobile hardware.

## Notes

* The modified version of the project includes an updated UI that more closely resembles ChatGPT, with chat bubbles in green and grey and a new AI‑generated logo.  The logo file is stored in `client/src/assets/logo.png` and imported into the header component.
* API keys are sensitive.  Avoid committing your personal key into version control.  Use the `GEMINI_API_KEY` environment variable instead when deploying or sharing your project.

Enjoy exploring the AI Code Assistant on your phone!