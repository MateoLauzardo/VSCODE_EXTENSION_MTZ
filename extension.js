// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const vscode = require('vscode');

// lets us start another program (python)
const { spawn } = require('child_process');
// helps build a file path
const path = require('path');


// NOTE: This is just a function that runs detect.py, gives it the text, returns the answer -> called once button is clicked
/** @param {string} sourceText */
function runDetector(sourceText) {
	return new Promise((resolve, reject) => {

		// where detect.py is (same folder as this file)
		const scriptPath = path.join(__dirname, 'detect.py');

		// start python running our script
		const child = spawn('python', [scriptPath]);


		// empty box to collect the answer
		let output = '';
		// empty box to collect any error text
		let errorOutput = '';


		// NOTE: collect the output from python
		// python's answer comes in pieces -> just add each piece to the box
		child.stdout.on('data', (chunk) => { output += chunk; });
		// same idea for errors
		child.stderr.on('data', (chunk) => { errorOutput += chunk; });


		// python is done now -> the box is full
		child.on('close', (code) => {
			// code not 0 = something broke
			if (code !== 0) {
				return reject(new Error('detect.py failed: ' + errorOutput));
			}
			// turn the text back into a real list
			try {
				resolve(JSON.parse(output));
			} catch (err) {
				reject(err);
			}
		});


		// python wouldn't even start (not installed?)
		child.on('error', reject);


		// NOTE send the file text INTO python
		child.stdin.write(sourceText);


		// tell python "that's all the text"
		child.stdin.end();
	});
}





// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {

	//NOTE: a value to keep track of the state of the button (on/off)
	let isOn = false;

	// invisible paint. make it once. hides text + removes its space.
	const hiddenType = vscode.window.createTextEditorDecorationType({
		textDecoration: 'none; display: none;'
	});


	// hides or shows comments in the current file. call this whenever things change.
	function refreshHiding() {
		// the file the user is looking at right now
		const editor = vscode.window.activeTextEditor;
		// no file open? do nothing
		if (!editor) {
			return;
		}

		// OFF -> paint an EMPTY list = unhide everything, then stop
		if (isOn === false) {
			editor.setDecorations(hiddenType, []);
			return;
		}

		// grab ALL the text in that file as one string
		const sourceText = editor.document.getText();

		// send it to python, get back the list of comments to hide
		runDetector(sourceText).then((comments) => {
			// turn each set of numbers into a VS Code "Range" (start -> end)
			/** @param {{startLine:number,startChar:number,endLine:number,endChar:number}} c */
			const ranges = comments.map((c) =>
				new vscode.Range(c.startLine, c.startChar, c.endLine, c.endChar)
			);
			// paint the invisible style on those ranges -> they vanish
			editor.setDecorations(hiddenType, ranges);
		}).catch((err) => {
			// python broke -> tell us, don't crash the editor
			vscode.window.showErrorMessage('detect.py error: ' + err.message);
		});
	}


	//! SECTION this is the command that is executed when the button is clicked
	const disposable = vscode.commands.registerCommand('button_press', function () {

		// flips each click, value survives -> set value to opposite 
		isOn = !isOn;    
		
		// $(eye) is a codicon; the rest of the string is literal label text
		if (isOn === true) {
			statusBarItem.text = '$(eye) Comments: ON';
		} else {
			statusBarItem.text = '$(eye-closed) Comments: OFF';
		}

		// do the hiding (or unhiding) now
		refreshHiding();

	});




	context.subscriptions.push(disposable);

	// re-run when you switch to a different file tab
	vscode.window.onDidChangeActiveTextEditor(() => {
		refreshHiding();
	}, null, context.subscriptions);

	// re-run when you type / edit the file
	vscode.workspace.onDidChangeTextDocument(() => {
		refreshHiding();
	}, null, context.subscriptions);



	

	//!SECTION: This creates a status bar
	// Create a status-bar button (bottom-right). It starts hidden until .show().
	const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
	
	statusBarItem.text = '$(eye-closed) Comments: OFF';

	//NOTE: connecting the button to the command we registered earlier. When the button is clicked, the command is executed.
	statusBarItem.command = 'button_press';

	statusBarItem.show();

	// Register it so it's disposed (removed from the bar) on deactivate.
	context.subscriptions.push(statusBarItem);
}







// This method is called when your extension is deactivated
function deactivate() {}

module.exports = {
	activate,
	deactivate
}
