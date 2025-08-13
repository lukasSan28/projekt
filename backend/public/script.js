document.addEventListener('DOMContentLoaded', () => {
    showSection('menuSection');
    loadMenu();
    loadOrders();
    loadAllergens();

    const form = document.getElementById('orderForm');
    if (form) {
        form.addEventListener('submit', handleOrderSubmit);
    }

    // Pridáme aspoň 1 výber jedla pri načítaní
    addItem();
});

function showSection(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
}

function loadMenu() {
    fetch('/menu')
        .then(res => res.json())
        .then(menu => {
            const div = document.getElementById('menu');
            div.innerHTML = '';

            menu.forEach(m => {
                const card = document.createElement('div');
                card.classList.add('card');

                const content = document.createElement('div');
                content.innerHTML = `<strong>${m.food_name}</strong> – ${m.price}€<br><small>Klikni pre zobrazenie alergénov</small>`;

                const allergenDiv = document.createElement('div');
                allergenDiv.classList.add('allergen-list');

                const image = document.createElement('img');
                image.src = `/images/${m.id}.jpg`;
                image.alt = `Obrázok jedla - ${m.food_name}`;
                image.classList.add('food-image');
                image.style.display = 'none';

                card.appendChild(content);
                card.appendChild(allergenDiv);
                card.appendChild(image);
                div.appendChild(card);

                card.addEventListener('click', () => {
                    if (allergenDiv.textContent !== '') {
                        allergenDiv.textContent = '';
                        image.style.display = 'none';
                        return;
                    }

                    fetch(`/allergens/${m.id}`)
                        .then(res => res.json())
                        .then(allergens => {
                            if (allergens.length > 0) {
                                allergenDiv.textContent = 'Alergény: ' + allergens.map(a => a.allergen_name || a.name).join(', ');
                            } else {
                                allergenDiv.textContent = 'Toto jedlo nemá žiadne alergény.';
                            }
                            image.style.display = 'block';
                        });
                });
            });
        });
}

function addItem() {
    fetch('/menu')
        .then(res => res.json())
        .then(menu => {
            const wrapper = document.createElement('div');
            wrapper.classList.add('item-row');

            const select = document.createElement('select');
            select.required = true;

            menu.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m.id;
                opt.textContent = `${m.food_name} – ${m.price}€`;
                select.appendChild(opt);
            });

            const qty = document.createElement('input');
            qty.type = 'number';
            qty.min = 1;
            qty.value = 1;
            qty.required = true;

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.textContent = '❌';
            removeBtn.classList.add('remove-item-btn');
            removeBtn.onclick = () => wrapper.remove();

            wrapper.appendChild(select);
            wrapper.appendChild(qty);
            wrapper.appendChild(removeBtn);

            document.getElementById('items').appendChild(wrapper);
        });
}


function handleOrderSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('userName').value;
    const phone = document.getElementById('userPhone').value;
    const address = document.getElementById('userAddress').value;

    const selects = document.querySelectorAll('#items select');
    const inputs = document.querySelectorAll('#items input[type="number"]');

    const items = Array.from(selects).map((s, i) => ({
        menu_id: s.value,
        quantity: parseInt(inputs[i].value)
    }));

    if (!name || !phone || !address || items.length === 0) {
        alert('Vyplň všetky údaje a pridaj aspoň jedno jedlo.');
        return;
    }

    fetch('/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, address, items })
    })
        .then(res => res.json())
        .then(() => {
            alert('Objednávka bola vytvorená!');
            document.getElementById('orderForm').reset();
            document.getElementById('items').innerHTML = '';
            addItem();
            loadOrders();
        });
}

function loadOrders() {
    fetch('/orders')
        .then(res => res.json())
        .then(data => {
            const container = document.getElementById('orders');
            container.innerHTML = '';

            data.forEach(order => {
                const div = document.createElement('div');
                div.classList.add('order-card');

                div.innerHTML = `
                    <strong>${order.name}</strong> (${order.phone})<br>
                    Adresa: ${order.address}<br>
                    Stav: ${order.status}<br>
                    Jedlá: ${order.items.map(i => i.food_name + ' x' + i.quantity).join(', ')}
                `;

                const select = document.createElement('select');
                const stavy = ['Nová', 'Spracováva sa', 'Doručené'];
                const aktualnyIndex = stavy.indexOf(order.status);

                stavy.forEach((stav, idx) => {
                    const opt = document.createElement('option');
                    opt.value = stav;
                    opt.textContent = stav;
                    if (stav === order.status) opt.selected = true;
                    if (idx < aktualnyIndex || aktualnyIndex === 2) opt.disabled = true;
                    select.appendChild(opt);
                });

                select.onchange = () => {
                    fetch(`/order/${order.id}/status`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: select.value })
                    }).then(() => loadOrders());
                };

                if (aktualnyIndex < 2) {
                    div.appendChild(select);
                }

                container.prepend(div);
            });
        });
}

function loadAllergens() {
    fetch('/allergens')
        .then(res => res.json())
        .then(allergens => {
            const list = document.getElementById('allergenList');
            list.innerHTML = '';

            allergens.forEach(a => {
                const li = document.createElement('li');
                li.textContent = a.allergen_name;
                list.appendChild(li);
            });
        });
}
