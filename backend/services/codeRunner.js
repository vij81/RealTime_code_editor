const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const TIMEOUT_MS = 8000; // 8 second execution limit

const safeRemoveDir = (dirPath) => {
  try {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch (err) {
    // Windows file locks may delay deletion; schedule delayed cleanup
    setTimeout(() => {
      try {
        if (fs.existsSync(dirPath)) {
          fs.rmSync(dirPath, { recursive: true, force: true });
        }
      } catch (e) {
        // ignore
      }
    }, 1500);
  }
};

const executeCode = async ({ language, code, input = '' }) => {
  const startTime = Date.now();
  const execId = crypto.randomBytes(8).toString('hex');
  const tempDir = path.join(os.tmpdir(), `codesync_exec_${execId}`);

  try {
    fs.mkdirSync(tempDir, { recursive: true });

    let runCommand = '';
    let runArgs = [];
    let sourceFileName = '';
    let compileCommand = null;
    let compileArgs = [];

    const normLang = (language || '').toLowerCase().trim();

    if (normLang === 'javascript' || normLang === 'js') {
      sourceFileName = 'main.js';
      runCommand = 'node';
      runArgs = [path.join(tempDir, sourceFileName)];
    } else if (normLang === 'python' || normLang === 'py') {
      sourceFileName = 'main.py';
      runCommand = process.platform === 'win32' ? 'python' : 'python3';
      runArgs = [path.join(tempDir, sourceFileName)];
    } else if (normLang === 'cpp' || normLang === 'c++' || normLang === 'c') {
      sourceFileName = 'main.cpp';
      const outExeName = process.platform === 'win32' ? 'main.exe' : 'main.out';
      const outExePath = path.join(tempDir, outExeName);
      compileCommand = 'g++';
      compileArgs = [path.join(tempDir, sourceFileName), '-o', outExePath];
      runCommand = outExePath;
      runArgs = [];
    } else if (normLang === 'java') {
      sourceFileName = 'Main.java';
      compileCommand = 'javac';
      compileArgs = [path.join(tempDir, sourceFileName)];
      runCommand = 'java';
      runArgs = ['-cp', tempDir, 'Main'];
    } else {
      return {
        success: false,
        stdout: '',
        stderr: `Unsupported language: ${language}. Supported languages are JavaScript, Python, C++, Java.`,
        executionTime: 0,
      };
    }

    // Write source code
    const sourceFilePath = path.join(tempDir, sourceFileName);
    fs.writeFileSync(sourceFilePath, code, 'utf8');

    // Compilation step if needed
    if (compileCommand) {
      const compileResult = await new Promise((resolve) => {
        let compErr = '';
        let timedOut = false;

        const compProcess = spawn(compileCommand, compileArgs, {
          cwd: tempDir,
          windowsHide: true,
        });

        const compTimer = setTimeout(() => {
          timedOut = true;
          compProcess.kill();
          resolve({
            success: false,
            stderr: `Compilation timed out after ${TIMEOUT_MS / 1000}s`,
          });
        }, TIMEOUT_MS);

        compProcess.stderr.on('data', (data) => {
          compErr += data.toString();
        });

        compProcess.on('error', (err) => {
          clearTimeout(compTimer);
          resolve({
            success: false,
            stderr: `Compiler error (${compileCommand}): ${err.message}. Ensure ${compileCommand} is installed and available in PATH.`,
          });
        });

        compProcess.on('close', (code) => {
          clearTimeout(compTimer);
          if (timedOut) return;
          if (code !== 0) {
            resolve({
              success: false,
              stderr: compErr || `Compilation failed with exit code ${code}`,
            });
          } else {
            resolve({ success: true, stderr: '' });
          }
        });
      });

      if (!compileResult.success) {
        safeRemoveDir(tempDir);
        return {
          success: false,
          stdout: '',
          stderr: compileResult.stderr,
          executionTime: Date.now() - startTime,
        };
      }
    }

    // Execution step
    const execResult = await new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const child = spawn(runCommand, runArgs, {
        cwd: tempDir,
        windowsHide: true,
      });

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill();
        resolve({
          success: false,
          stdout,
          stderr: stderr + `\n[Execution timed out after ${TIMEOUT_MS / 1000}s]`,
        });
      }, TIMEOUT_MS);

      // Handle stdin if provided
      if (input && child.stdin) {
        try {
          child.stdin.write(input);
          child.stdin.end();
        } catch (e) {
          // ignore stdin stream error
        }
      } else if (child.stdin) {
        child.stdin.end();
      }

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        resolve({
          success: false,
          stdout,
          stderr: `Runtime execution error (${runCommand}): ${err.message}. Ensure runtime is installed.`,
        });
      });

      child.on('close', (exitCode) => {
        clearTimeout(timer);
        if (timedOut) return;
        resolve({
          success: exitCode === 0,
          stdout,
          stderr,
          exitCode,
        });
      });
    });

    const executionTime = Date.now() - startTime;
    safeRemoveDir(tempDir);

    return {
      success: execResult.success,
      stdout: execResult.stdout,
      stderr: execResult.stderr,
      executionTime,
    };
  } catch (err) {
    safeRemoveDir(tempDir);
    return {
      success: false,
      stdout: '',
      stderr: `Internal execution error: ${err.message}`,
      executionTime: Date.now() - startTime,
    };
  }
};

module.exports = {
  executeCode,
};
