const gridContainerEle = document.querySelector(".grid-container");
const difficultyDropdownEle = document.querySelector("#difficulty-dropdown");
const newPuzzleBtnEle = document.querySelector("#new-puzzle");
const checkAnswersBtnEle = document.querySelector("#check-answers");
const showSolutionBtnEle = document.querySelector("#show-solution");
const acrossCluesEle = document.querySelector("#across-clues");
const downCluesEle = document.querySelector("#down-clues");
const solutionEle = document.querySelector("#solution");

let gridSize; // size of the grid
let difficulty; // difficulty of the puzzle
let targetWordCount; // target number of words to place
let currWordCount; // current number of words placed
let word2DArr; // 2D array to store the words
let wordList = []; // list of words to place
let placedWords = []; // list of placed words
let directions = 0; // 0 for across, 1 for down
let acrossCount = 0; // count of across words
let downCount = 0; // count of down words
let nextClueNum = 1; // count of clue numbers

function generateGrid() {
    difficulty = difficultyDropdownEle.value;
    // Use the same difficulty when refreshing the page
    localStorage.setItem('crossword-difficulty', difficulty);

    if (difficulty === "easy") {
        gridSize = 10;
        targetWordCount = 10;
    } else if (difficulty === "medium") {
        gridSize = 15;
        targetWordCount = 20;
    } else {
        gridSize = 20;
        targetWordCount = 30;
    }

    // Try up to 20 times to generate a grid that meets the target word count
    let attempts = 0;
    const maxAttempts = 20;

    do {
        // Reset variables for each attempt
        currWordCount = 0;
        wordList = [];
        placedWords = [];
        directions = 0;
        acrossCount = 0;
        downCount = 0;
        nextClueNum = 1;
        word2DArr = generateEmptyArr(); // Clears the grid

        // Generate the grid
        generate2DArr();

        // If the grid is generated successfully, break the loop
        attempts++;
        if (currWordCount >= targetWordCount) {
            console.log(`Success! Generated in ${attempts} attempts.`);
            break;
        }
    } while (attempts < maxAttempts);

    if (currWordCount < targetWordCount) {
        console.warn(`Failed to generate full puzzle after ${maxAttempts} attempts. Got ${currWordCount}/${targetWordCount} words.`);
    }

    gridContainerEle.innerHTML = "";
    gridContainerEle.style.gridTemplateColumns = `repeat(${gridSize}, 40px)`; // Set the grid size
    gridContainerEle.style.gridTemplateRows = `repeat(${gridSize}, 40px)`;



    // Generate the clue list
    let acrossCluesHTML = "";
    let downCluesHTML = "";

    // Sort words by number for the list
    placedWords.sort((a, b) => a.number - b.number);

    placedWords.forEach(w => {
        if (w.direction === 0) {
            acrossCluesHTML += `<div class="clue-item"><strong>${w.number}.</strong> ${w.word.clue}</div>`;
        } else {
            downCluesHTML += `<div class="clue-item"><strong>${w.number}.</strong> ${w.word.clue}</div>`;
        }
    });

    acrossCluesEle.innerHTML = acrossCluesHTML;
    downCluesEle.innerHTML = downCluesHTML;

    // Generate the grid
    word2DArr.forEach((row, rowIndex) => {
        row.forEach((char, colIndex) => {
            const cellEle = document.createElement("div");
            if (char === "") {
                cellEle.classList.add("cell", "black-cell");
            } else {
                // create input element
                cellEle.classList.add("cell");
                const inputEle = document.createElement("input");

                // set input element properties
                inputEle.type = "text";
                inputEle.maxLength = 1;

                inputEle.dataset.row = rowIndex;
                inputEle.dataset.col = colIndex;
                inputEle.dataset.answer = char;

                // set clue number
                const clueNum = placedWords.find(w => w.row === rowIndex && w.col === colIndex)?.number;
                if (clueNum) {
                    const numSpan = document.createElement("span");
                    numSpan.classList.add("number");
                    numSpan.innerText = clueNum;
                    cellEle.appendChild(numSpan);
                }

                cellEle.appendChild(inputEle);
            }
            gridContainerEle.appendChild(cellEle);
        });
    });

}

function generateEmptyArr() {
    return Array.from({ length: gridSize }, () => Array(gridSize).fill(""));
}

function generate2DArr() {
    // shuffle the words and copy them to wordList
    let wordList = [...wordBank];
    wordList.sort(() => Math.random() - 0.5);

    // choose the first word and place it in the center of the grid
    let firstWord = wordList[0];
    let startRow = Math.floor(gridSize / 2);
    let startCol = Math.floor((gridSize - firstWord.word.length) / 2);
    placeWord(firstWord, startRow, startCol, directions);

    for (let i = 1; i < wordList.length; i++) {
        if (currWordCount === targetWordCount) {
            break;
        }
        let wordToPlace = wordList[i]; // choose the first word from the word list
        let placed = false;
        for (let j = 0; j < placedWords.length; j++) { // iterate through the placed words
            let targetWord = placedWords[j];
            for (let k = 0; k < targetWord.word.word.length; k++) { // iterate through the letters of the target word
                for (let l = 0; l < wordToPlace.word.length; l++) { // iterate through the letters of the word to place
                    if (targetWord.word.word[k] === wordToPlace.word[l]) { // if there is a common letter

                        // check if the direction is valid
                        let newDirection = 1 - targetWord.direction;
                        if (newDirection === 0 && acrossCount >= targetWordCount / 2) {
                            continue;
                        }
                        if (newDirection === 1 && downCount >= targetWordCount / 2) {
                            continue;
                        }

                        // if the target word is across
                        if (targetWord.direction === 0) {
                            startRow = targetWord.row - l;
                            startCol = targetWord.col + k;
                        } else { // if the target word is down
                            startRow = targetWord.row + k;
                            startCol = targetWord.col - l;
                        }

                        // check if the placement is valid
                        if (checkValidPlacement(wordToPlace, startRow, startCol, newDirection)) {
                            placeWord(wordToPlace, startRow, startCol, newDirection); // place the word
                            placed = true;
                            break;
                        }
                    }
                }
                if (placed) {
                    break;
                }
            }
            if (placed) {
                break;
            }
        }
    }

}

// place the word in the grid -> update word2DArr 
//                            -> update placedWords 
//                            -> update currWordCount 
//                            -> update directions 
//                            -> remove word from wordList
function placeWord(word, row, col, direction) {

    for (let i = 0; i < word.word.length; i++) {
        if (direction === 0) {
            word2DArr[row][col + i] = word.word[i];
        } else {
            word2DArr[row + i][col] = word.word[i];
        }
    }

    // add clue number to the word
    let clueNum;
    const existingClueNum = placedWords.find(w => w.row === row && w.col === col);
    if (existingClueNum) {
        clueNum = existingClueNum.number;
    } else {
        clueNum = nextClueNum;
        nextClueNum++;
    }

    placedWords.push({ word: word, row: row, col: col, direction: direction, number: clueNum });
    currWordCount++;
    if (direction === 0) {
        acrossCount++;
    } else {
        downCount++;
    }
}

/**
 * check if the word placement is valid
 * 1. check boundary: check if the word is within the grid
 * 2. check overlap: check if the word overlaps with other words
 * 3. check head and tail: check if the word is not too close to other words (avoid becoming a conjoined twin)
 * 4. check side: check if the word is not too close to other words (avoid parallel)
 */
function checkValidPlacement(wordObj, row, col, direction) {
    const word = wordObj.word;

    // 1. check boundary
    if (row < 0 || col < 0) return false;
    if (direction === 0) { // Across
        if (col + word.length > gridSize) return false;
    } else { // Down
        if (row + word.length > gridSize) return false;
    }

    // Check for duplicate start position in same direction (Fix for duplicate clue numbers)
    // We cannot place a word if there is already a word starting at the same cell with the same direction
    const existingSameDirWord = placedWords.some(w => w.row === row && w.col === col && w.direction === direction);
    if (existingSameDirWord) return false;

    // 2 & 4. check overlap and side
    for (let i = 0; i < word.length; i++) {
        let currRow;
        let currCol;
        if (direction === 0) { // if the word is across
            currRow = row; // the row is the same
            currCol = col + i; // the column is increasing
        } else { // if the word is down
            currRow = row + i; // the row is increasing
            currCol = col; // the column is the same
        }
        const cellChar = word2DArr[currRow][currCol];

        // 2. check overlap
        // If the cell is not empty and the character in the cell is not the same as the character in the word to be placed
        if (cellChar !== "" && cellChar !== word[i]) {
            return false;
        }

        // 4. check side
        // Only when the cell is empty (meaning it's a new word, not an intersection), check the sides
        // if the cell is not empty, it's an intersection, so we don't need to check the sides
        if (cellChar === "") {
            if (direction === 0) { // if the word is across, check the top and bottom
                if (currRow > 0 && word2DArr[currRow - 1][currCol] !== "") return false;
                if (currRow < gridSize - 1 && word2DArr[currRow + 1][currCol] !== "") return false;
            } else { // if the word is down, check the left and right
                if (currCol > 0 && word2DArr[currRow][currCol - 1] !== "") return false;
                if (currCol < gridSize - 1 && word2DArr[currRow][currCol + 1] !== "") return false;
            }
        }
    }

    // 3. check head and tail
    // check the cell before the head
    let headRow;
    let headCol;
    if (direction === 0) { // if the word is across
        headRow = row; // the row is the same
        headCol = col - 1; // the column is decreasing
    } else { // if the word is down
        headRow = row - 1; // the row is decreasing
        headCol = col; // the column is the same
    }
    // If the cell is not out of bounds and the cell before the head is not empty -> fail (avoid becoming a conjoined twin)
    if (headRow >= 0 && headCol >= 0 && headRow < gridSize && headCol < gridSize) {
        if (word2DArr[headRow][headCol] !== "") return false;
    }

    // check the cell after the tail
    let tailRow;
    let tailCol;
    if (direction === 0) { // if the word is across
        tailRow = row; // the row is the same
        tailCol = col + word.length; // the column is increasing
    } else { // if the word is down
        tailRow = row + word.length; // the row is increasing
        tailCol = col; // the column is the same
    }
    // If the cell is not out of bounds and the cell after the tail is not empty -> fail
    if (tailRow >= 0 && tailCol >= 0 && tailRow < gridSize && tailCol < gridSize) {
        if (word2DArr[tailRow][tailCol] !== "") return false;
    }

    return true;
}


// Keydown event listener
gridContainerEle.addEventListener('keydown', (e) => {
    if (e.target.tagName !== 'INPUT') return;
    if (!e.key.startsWith('Arrow')) return;

    let currentRow = parseInt(e.target.dataset.row);
    let currentCol = parseInt(e.target.dataset.col);

    let nextRow = currentRow;
    let nextCol = currentCol;

    switch (e.key) {
        case 'ArrowUp':
            nextRow--;
            break;
        case 'ArrowDown':
            nextRow++;
            break;
        case 'ArrowLeft':
            nextCol--;
            break;
        case 'ArrowRight':
            nextCol++;
            break;
    }

    const nextInput = document.querySelector(
        `input[data-row="${nextRow}"][data-col="${nextCol}"]`
    );

    if (nextInput) {
        nextInput.focus();
        e.preventDefault();
    }
});

checkAnswersBtnEle.addEventListener("click", () => {
    const inputs = gridContainerEle.querySelectorAll("input");
    inputs.forEach(input => {
        const userAnswer = input.value.toUpperCase();
        const correctAnswer = input.dataset.answer;

        // Reset classes on parent cell
        input.parentElement.classList.remove("correct", "incorrect");

        if (userAnswer === correctAnswer) {
            input.parentElement.classList.add("correct");
        } else {
            input.parentElement.classList.add("incorrect");
        }
    });
});


let showingSolution = false;
let userAnswers = {}; // Store user inputs: { "row-col": value }

showSolutionBtnEle.addEventListener("click", () => {
    const inputs = gridContainerEle.querySelectorAll("input");

    if (!showingSolution) {
        // Switch to Show Solution Mode
        userAnswers = {}; // Reset storage
        inputs.forEach(input => {
            const key = `${input.dataset.row}-${input.dataset.col}`;
            userAnswers[key] = input.value; // Save current user input

            input.value = input.dataset.answer; // Fill with correct answer
            input.disabled = true; // Make read-only

            // Clear validation styles for a clean solution view
            input.parentElement.classList.remove("correct", "incorrect");
            // Optionally add a "solution" style if needed, but clean is fine
            input.parentElement.classList.add("correct");
        });
        showSolutionBtnEle.innerText = "Hide Solution";
        showingSolution = true;
    } else {
        // Revert to User's Game State
        inputs.forEach(input => {
            const key = `${input.dataset.row}-${input.dataset.col}`;
            input.value = userAnswers[key] || ""; // Restore user input
            input.disabled = false; // Enable editing
            input.parentElement.classList.remove("correct", "incorrect");
        });
        showSolutionBtnEle.innerText = "Show Solution";
        showingSolution = false;
    }
});

newPuzzleBtnEle.addEventListener("click", () => {
    // Reset Show Solution state when creating new puzzle
    showingSolution = false;
    showSolutionBtnEle.innerText = "Show Solution";
    generateGrid();
});

window.addEventListener("load", () => {
    const savedDifficulty = localStorage.getItem('crossword-difficulty');
    if (savedDifficulty) {
        difficultyDropdownEle.value = savedDifficulty;
    }
    generateGrid();
});