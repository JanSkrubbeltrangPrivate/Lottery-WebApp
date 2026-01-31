const KEY = "LotteryData"
let DATA = LoadFromLocalStorage(KEY)

RenderparticipantLines(DATA)

function SavetoLocalStorage(key, Data) {
    const telegram = { Version: "1.0", Data: Data }

    const jsonString = JSON.stringify(telegram);
    window.localStorage.setItem(key, jsonString)
}

function LoadFromLocalStorage(key) {
    const jsonString = window.localStorage.getItem(key)
    const data = parseJsonString(jsonString)
    validateContent(data)
    return data
}

function parseJsonString(input) {
    if (!input) return []
    try {
        const storedData = JSON.parse(input)
        if (Array.isArray(storedData)) return storedData
        if (storedData && Array.isArray(storedData.Data)) return storedData.Data
    } catch (e) {
        console.warn('Failed to parse JSON stored data:', e)
    }
    return []

} 

function GiveTicket() {
    const selector = document.querySelector(".ticket-holder")
    const participant = selector ? selector.value.trim() : ""
    const quantityElem = document.querySelector(".ticket-quantity")
    if (!participant) return
    if (quantityElem == null) return
    const qty = Math.max(1, parseInt(quantityElem.value, 10) || 1)
    const found = DATA.find(d => d.name === participant)
    if (found) {
        found.tickets += qty
    } else {
        DATA.push({ name: participant, tickets: qty })
    }
    RenderparticipantLines(DATA)
    selector.value = ""
} 

function TakeTicket() {
    const selector = document.querySelector(".ticket-holder")
    const participant = selector ? selector.value.trim() : ""
    const quantityElem = document.querySelector(".ticket-quantity")
    if (!participant) return
    if (quantityElem == null) return
    const qty = Math.max(1, parseInt(quantityElem.value, 10) || 1)
    const foundIndex = DATA.findIndex(d => d.name === participant)
    if (foundIndex !== -1) {
        if (DATA[foundIndex].tickets > qty) {
            DATA[foundIndex].tickets -= qty
        } else {
            DATA.splice(foundIndex, 1)
        }
    }
    RenderparticipantLines(DATA)
    selector.value = ""
} 

function GetNumberofTickets(data) {
    return data.map(e => e.tickets).reduce((partialSum, a) => partialSum + a, 0)
}

function ClearTickets() {
    if (confirm("Are you sure you want to clear all tickets?")) {
        while (DATA.length > 0) DATA.pop()
        RenderparticipantLines(DATA)
    }
}

function DrawTicket() {
    if (DATA.length == 0) {
        alert("No tickets to draw.")
        return
    }
    if (!confirm("Are you sure you want to draw a winner?")) return

    const sortedData = [...DATA].sort((a, b) => a.name.localeCompare(b.name))

    const numberofTickets = GetNumberofTickets(sortedData)
    let draw = Math.floor(Math.random() * numberofTickets) + 1
    const total = document.getElementById("winner-tickets")
    const drawn = document.getElementById("winner-ticket")
    const plaque = document.querySelector(".winner-plaque")
    const background = document.querySelector(".winner-banner")
    const winnerfound = plaque.querySelector(".winner-name")
    if (winnerfound) plaque.removeChild(winnerfound)
    background.hidden = false
    SetButtonState(true)
    total.innerText = numberofTickets
    drawn.innerText = draw
    const players = document.querySelector(".winner-list")
    players.innerHTML = ""
    let index = 0
    let winner
    for (let i = 0; i < sortedData.length; i++) {
        const playerDiv = document.createElement("div")
        const player = sortedData[i]
        const start = index + 1
        const end = player.tickets + index
        playerDiv.innerText = `${player.name} (${start} - ${end})`
        players.append(playerDiv)
        index += player.tickets
        if (start <= draw && draw <= end) winner = player;
    }
    const playerDiv = document.createElement("div")
    playerDiv.innerText = `Winner is ${winner.name}`
    playerDiv.classList.add('winner-name')
    plaque.append(playerDiv)
} 

function SetButtonState(state) {
    const buttons = document.querySelectorAll(".button")
    for (let i = 0; i < buttons.length; i++) buttons[i].disabled = state
}

function HideWinner() {
    const window = document.querySelector(".winner-banner")
    window.hidden = true;
    SetButtonState(false)
}

function RenderparticipantLines(data) {
    const participantContainer = document.querySelector(".participant-rows")
    if (!participantContainer) return
    participantContainer.innerHTML = ""
    if (data && data.length > 0) {
        const frag = document.createDocumentFragment()
        data.sort((a, b) => a.name.localeCompare(b.name)).forEach(value => {
            const name = document.createElement('div')
            name.textContent = value.name
            name.classList.add("participant-name")
            frag.appendChild(name);
            const tickets = document.createElement('div')
            tickets.textContent = value.tickets
            tickets.classList.add("participant-ticket")
            frag.appendChild(tickets)
        })
        participantContainer.appendChild(frag)
    }

    const totalSpan = document.getElementById("total-tickets")
    if (totalSpan != null) totalSpan.innerText = GetNumberofTickets(data || [])
    const quantity = document.querySelector(".ticket-quantity")
    if (quantity != null) quantity.value = 1
    SetSelector(data || [])
    SavetoLocalStorage(KEY, data || [])
} 

function SetSelector(participants) {
    const SelectorContainer = document.querySelector(".ticket-holders")
    if (!SelectorContainer) return
    SelectorContainer.innerHTML = ""
    const names = participants.map(p => p.name).sort((a,b) => a.localeCompare(b))
    const frag = document.createDocumentFragment()
    names.forEach(name => {
        const option = document.createElement("option")
        option.value = name
        option.text = name
        frag.append(option)
    })
    SelectorContainer.append(frag)
} 

function ExportTickets() {
    if (!confirm("Are you sure you want to export current tickets?")) return
    const jsonString = JSON.stringify({ Version: "1.0", Data: DATA }, null, 2)
    download(jsonString, 'Tickets.json', 'application/json')
} 

function ImportTickets() {
    if (confirm("Are you sure you want to import datafile?")) getContent()
}

async function getContentAsync() {
    let [fh] = await window.showOpenFilePicker()
    const file = await fh.getFile()
    const contents = await file.text()
    return contents
}

function getContent() {
    let filelist
    let input = document.createElement('input')
    input.type = "file"
    input.onchange = async item => {
        let files = Array.from(input.files);
        if (files.length == 1) {
            const contents = await files[0].text()
            const data = parseJsonString(contents)
            try {
                validateContent(data)    
            }
            catch (err) {
                await alert(err)
                return
            }
            DATA = data
            RenderparticipantLines(DATA)
        }
        return "[]"
    }
    input.click()

}

function validateContent(contents) {
    if (!Array.isArray(contents)) throw new Error("Unknown FileFormat")
    contents.forEach(item => {
        if (!item || typeof item.name !== 'string' || typeof item.tickets !== 'number') throw new Error("Unknown FileFormat")
        if (Object.keys(item).length !== 2) throw new Error("Unknown FileFormat")
    })
} 

function download(content, fileName, contentType) {
    var a = document.createElement("a")
    var file = new Blob([content], { type: contentType })
    a.href = URL.createObjectURL(file)
    a.download = fileName
    a.click()
}

// Attach UI event listeners (replace inline handlers)
document.addEventListener('DOMContentLoaded', () => {
    const byId = id => document.getElementById(id)
    byId('ticket-add')?.addEventListener('click', GiveTicket)
    byId('ticket-remove')?.addEventListener('click', TakeTicket)
    byId('draw-ticket')?.addEventListener('click', DrawTicket)
    byId('clear-ticket')?.addEventListener('click', ClearTickets)
    byId('import-tickets')?.addEventListener('click', ImportTickets)
    byId('export-tickets')?.addEventListener('click', ExportTickets)
    const winnerClose = byId('winner-close')
    winnerClose?.addEventListener('click', HideWinner)
    winnerClose?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') HideWinner() })
    // Enter in quantity or holder triggers add
    const quantity = document.getElementById('ticket-quantity')
    const holder = document.getElementById('ticket-holder')
    const tryAdd = (e) => { if (e.key === 'Enter') { e.preventDefault(); GiveTicket() } }
    quantity?.addEventListener('keydown', tryAdd)
    holder?.addEventListener('keydown', tryAdd)
})