// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const vscode = require('vscode');

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed




/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {

	//NOTE: a value to keep track of the state of the button (on/off)
	let isOn = false;

	//! SECTION function registed command ID
	const disposable = vscode.commands.registerCommand('button_press', function () {

		// flips each click, value survives -> set value to opposite 
		isOn = !isOn;    
		
		// $(eye) is a codicon; the rest of the string is literal label text
		if (isOn === true) {
			statusBarItem.text = '$(eye) Comments: ON';
		} else {
			statusBarItem.text = '$(eye-closed) Comments: OFF';
		}


		//NOTE: what you want the function to do when button is pressed
		//TODO: add a function that was made in python and call it here.
		vscode.window.showInformationMessage('Hello World from MTZ_comment!');

	});

	context.subscriptions.push(disposable);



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
