const KEY = "LotteryData"
let DATA = LoadFromLocalStorage(KEY)

RenderparticipantLines(DATA)

// Focus management for modal
let PREVIOUS_FOCUS = null

function getFocusableElements(container) {
    return Array.from(container.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'))
        .filter(el => el.offsetParent !== null)
}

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

async function ClearTickets() {
    const ok = await showConfirm("Are you sure you want to clear all tickets?")
    if (!ok) return
    DATA.length = 0
    RenderparticipantLines(DATA)
} 

async function DrawTicket() {
    if (DATA.length == 0) {
        alert("No tickets to draw.")
        return
    }
    const ok = await showConfirm("Draw a winner now? This will reveal the winner to everyone.")
    if (!ok) return

    const sortedData = [...DATA].sort((a, b) => a.name.localeCompare(b.name))

    const numberofTickets = GetNumberofTickets(sortedData)
    let draw = Math.floor(Math.random() * numberofTickets) + 1
    const total = document.getElementById("winner-tickets")
    const drawn = document.getElementById("winner-ticket")

    // clear previous winner display
    const modalBody = document.querySelector('#winnerModal .modal-body')
    const prevWinnerName = modalBody.querySelector('.winner-name')
    if (prevWinnerName) prevWinnerName.remove()

    SetButtonState(true)
    total.innerText = numberofTickets
    drawn.innerText = draw
    const players = document.getElementById("winner-list")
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
    modalBody.append(playerDiv)

    // show as Bootstrap modal
    PREVIOUS_FOCUS = document.activeElement
    const winnerModalEl = document.getElementById('winnerModal')
    if (winnerModalEl && window.bootstrap) {
        const winnerModal = new bootstrap.Modal(winnerModalEl)
        winnerModal.show()
    } else {
        // fallback: nothing to do (older inline modal remains hidden)
    }

    // focus management: trap focus inside plaque and focus it
    PREVIOUS_FOCUS = document.activeElement
    plaque.focus()
    const focusable = getFocusableElements(plaque)
    const first = focusable[0] || plaque
    const last = focusable[focusable.length - 1] || first

    _trapHandler = function (e) {
        if (e.key === 'Escape') {
            e.preventDefault()
            HideWinner()
            return
        }
        if (e.key === 'Tab') {
            if (focusable.length === 0) {
                e.preventDefault()
                plaque.focus()
                return
            }
            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault()
                    last.focus()
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }
    }
    plaque.addEventListener('keydown', _trapHandler)
} 

function SetButtonState(state) {
    const buttons = document.querySelectorAll(".button")
    for (let i = 0; i < buttons.length; i++) buttons[i].disabled = state
}

function HideWinner() {
    const winnerModalEl = document.getElementById('winnerModal')
    if (winnerModalEl && window.bootstrap) {
        const m = bootstrap.Modal.getInstance(winnerModalEl)
        if (m) m.hide()
    }
    SetButtonState(false)
    try { PREVIOUS_FOCUS?.focus() } catch (e) {}
    PREVIOUS_FOCUS = null
} 

/**
 * Show confirmation using Bootstrap modal; resolves true for OK, false for Cancel
 */
function showConfirm(message) {
    return new Promise(resolve => {
        const msg = document.getElementById('confirm-message')
        const confEl = document.getElementById('confirmModal')
        const ok = document.getElementById('confirm-ok')
        const cancel = document.getElementById('confirm-cancel')
        if (!confEl || !ok || !cancel || !msg || !window.bootstrap) {
            resolve(window.confirm(message))
            return
        }
        msg.textContent = message
        PREVIOUS_FOCUS = document.activeElement
        const modal = new bootstrap.Modal(confEl)
        let resolved = false
        const onOk = () => { resolved = true; cleanup(); resolve(true) }
        const onHidden = () => { if (!resolved) resolve(false); cleanup() }
        function cleanup() {
            ok.removeEventListener('click', onOk)
            confEl.removeEventListener('hidden.bs.modal', onHidden)
            try { PREVIOUS_FOCUS?.focus() } catch (e) {}
            PREVIOUS_FOCUS = null
            modal.hide()
        }
        ok.addEventListener('click', onOk)
        confEl.addEventListener('hidden.bs.modal', onHidden)
        modal.show()
    })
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

async function ExportTickets() {
    const ok = await showConfirm("Export current tickets as a JSON file?")
    if (!ok) return
    const jsonString = JSON.stringify({ Version: "1.0", Data: DATA }, null, 2)
    download(jsonString, 'Tickets.json', 'application/json')
}  

async function ImportTickets() {
    const ok = await showConfirm("Import datafile and replace current tickets?")
    if (!ok) return
    getContent()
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

// Attach UI event listeners (replace inline handlers) and initialize Bootstrap modal behavior
document.addEventListener('DOMContentLoaded', () => {
    const byId = id => document.getElementById(id)
    byId('ticket-add')?.addEventListener('click', GiveTicket)
    byId('ticket-remove')?.addEventListener('click', TakeTicket)
    byId('draw-ticket')?.addEventListener('click', DrawTicket)
    byId('clear-ticket')?.addEventListener('click', ClearTickets)
    byId('import-tickets')?.addEventListener('click', ImportTickets)
    byId('export-tickets')?.addEventListener('click', ExportTickets)

    // wire up close for winner modal (Bootstrap handles close) and restore focus on hidden
    const winnerModalEl = document.getElementById('winnerModal')
    if (winnerModalEl) {
        winnerModalEl.addEventListener('hidden.bs.modal', () => {
            SetButtonState(false)
            try { PREVIOUS_FOCUS?.focus() } catch (e) {}
            PREVIOUS_FOCUS = null
        })
    }

    // Confirm modal OK button handler is set in showConfirm when used; provide a small fallback
    const confirmOk = document.getElementById('confirm-ok')
    if (confirmOk) confirmOk.addEventListener('keydown', e => { if (e.key === 'Enter') confirmOk.click() })

    // Enter in quantity or holder triggers add
    const quantity = document.getElementById('ticket-quantity')
    const holder = document.getElementById('ticket-holder')
    const tryAdd = (e) => { if (e.key === 'Enter') { e.preventDefault(); GiveTicket() } }
    quantity?.addEventListener('keydown', tryAdd)
    holder?.addEventListener('keydown', tryAdd)
})