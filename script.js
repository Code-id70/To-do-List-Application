const itemList = [];

displayList();

function displayList() {
    let itemListHTML = '';
    
    /*
    Instead of for loop, i can use for each loop

    itemList.forEach(function(todoObject, index){
      for (let i = 0; i < itemList.length; i++){

          // const name = tobedoneObject.name; 
          const {name} = tobedoneObject;

          const dueDate = tobedoneObject.dueDate;
          const html = `
              <div> ${name}    </div>
              <div> ${dueDate} </div>
              <button onclick="
                itemList.splice(${index},1);
                displayList();
              " class="remove-button">Remove</button>
            `;

          itemListHTML += html;
      });
    */

    // Here I used a technique called generating the HTML
    // Instead of writing all the HTML, I use JavaScript to generate the HTML
    for (let i = 0; i < itemList.length; i++) {
        const todoObject = itemList[i]; // Corrected variable name

        // const name = todoObject.name; 
        const { name, dueDate } = todoObject; // Corrected variable name

        // Format the due date to replace 'T' with a space
        const formattedDueDate = dueDate.replace('T', ' ');

        const html = `
            <div> ${name}    </div>
            <div> ${formattedDueDate} </div> <!-- Use formattedDueDate here -->
            <button onclick="
                itemList.splice(${i},1);
                displayList();
            " class="remove-button">Remove</button>
        `;

        itemListHTML += html;
    }

    document.querySelector('.js-item-list').innerHTML = itemListHTML;
}

document.querySelector('.js-add-item').addEventListener('click', () => {
    updateList();
});

// Using enter key to add item 
document.body.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        updateList();
    }
});

function updateList() {
    const inputElement = document.querySelector('.js-name-input');
    const name = inputElement.value;

    // This code fetches and updates the date, and displays it on the page
    const dateInputElement = document.querySelector('.js-due-date');
    const dueDate = dateInputElement.value;

    itemList.push(
        { name: name, dueDate: dueDate }
        // or name, dueDate
    );

    inputElement.value = '';
    dateInputElement.value = '';

    displayList();
}
