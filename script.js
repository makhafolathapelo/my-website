const searchBtn = document.getElementById('searchBtn');
const countryInput = document.getElementById('countryInput');
const dashboard = document.getElementById('dashboard');
const errorMsg = document.getElementById('errorMsg');
const loader = document.getElementById('loader');

const convertBtn = document.getElementById('convertBtn');
const calcAmountInput = document.getElementById('calcAmount');
const baseCurrencySelect = document.getElementById('baseCurrency');
const exchangeOutput = document.getElementById('exchangeOutput');

let currentTargetCurrencyCode = null;

searchBtn.addEventListener('click', processMainSearch);
countryInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') processMainSearch(); });

async function processMainSearch() {
    const text = countryInput.value.trim().toLowerCase();
    if (text !== '') fetchCountryData(text);
}

async function fetchCountryData(countryName) {
    dashboard.classList.add('hidden');
    errorMsg.classList.add('hidden');
    loader.classList.remove('hidden');
    exchangeOutput.innerText = "...";

    try {
        const response = await fetch(`https://restcountries.com/v3.1/name/${countryName}`);
        if (!response.ok) throw new Error('Country not found');

        const data = await response.json();
        const country = data[0];

        updateUI(country);

        if (country.latlng) {
            const lat = country.latlng[0];
            const lng = country.latlng[1];
            document.getElementById('mapLink').href = `https://www.google.com/maps?q=${lat},${lng}`;
        }

        if (country.currencies) {
            currentTargetCurrencyCode = Object.keys(country.currencies)[0];
            document.getElementById('targetCurrencyDisplay').innerText = `${currentTargetCurrencyCode} (${country.currencies[currentTargetCurrencyCode].name})`;
            convertBtn.onclick = convertCurrency;
        }

        fetchWikiSummary(country.name.common);

        if (country.cca2) {
            fetchHolidays(country.cca2);
        }

        dashboard.classList.remove('hidden');
    } catch (error) {
        errorMsg.classList.remove('hidden');
    } finally {
        loader.classList.add('hidden');
    }
}

function updateUI(data) {
    document.getElementById('countryName').innerText = data.name.common;
    document.getElementById('flagImg').src = data.flags.svg;
    document.getElementById('capitalCity').innerText = data.capital ? data.capital[0] : "None";
    document.getElementById('population').innerText = data.population.toLocaleString();
}

async function convertCurrency() {
    const baseCode = baseCurrencySelect.value;
    const amount = parseFloat(calcAmountInput.value) || 1000;
    if (!currentTargetCurrencyCode) return;
    if (baseCode === currentTargetCurrencyCode) { exchangeOutput.innerText = amount.toFixed(2); return; }

    try {
        exchangeOutput.innerText = "Loading...";
        const res = await fetch(`https://api.frankfurter.app/latest?from=${baseCode}&to=${currentTargetCurrencyCode}`);
        const data = await res.json();
        const converted = (amount * data.rates[currentTargetCurrencyCode]).toFixed(2);
        exchangeOutput.innerText = `${converted} ${currentTargetCurrencyCode}`;
        exchangeOutput.style.color = "green";
    } catch {
        exchangeOutput.innerText = "Conversion failed";
        exchangeOutput.style.color = "red";
    }expal
}

async function fetchWikiSummary(country) {
    const summaryBox = document.getElementById('wikiSummary');
    try {
        summaryBox.innerText = "Loading...";
        const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${country}`);
        const data = await res.json();
        summaryBox.innerText = data.extract || "No summary available.";
    } catch {
        summaryBox.innerText = "Could not load summary.";
    }
}

async function fetchHolidays(countryCode) {
    const holidayList = document.getElementById('holidayList');
    try {
        holidayList.innerHTML = "<li>Loading...</li>";
        const res = await fetch(`https://date.nager.at/api/v3/NextPublicHolidays/${countryCode}`);
        if (!res.ok) throw new Error("No data");
        const holidays = await res.json();

        holidayList.innerHTML = "";
        for (let i = 0; i < Math.min(3, holidays.length); i++) {
            const li = document.createElement('li');
            li.innerText = `🛑 ${holidays[i].date}: ${holidays[i].name}`;
            holidayList.appendChild(li);
        }
        if (holidays.length === 0) holidayList.innerHTML = "<li>No upcoming holidays found.</li>";
    } catch {
        holidayList.innerHTML = "<li>Could not load holidays.</li>";
    }
}
