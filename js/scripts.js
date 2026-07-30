/*BASIS URL*/
const URL_BASE = "https://hdm-stuttgart.de/mediathek/mediathek_api";



/*DARDMODE-SCHALTER*/
const html = document.documentElement;
const toggle = document.querySelector("#toggle");

const saved_theme = localStorage.getItem("theme") ?? "light";
set_theme(saved_theme);

toggle.addEventListener("click", () => {
    const current_theme = html.dataset.theme ?? "light";
    set_theme(current_theme === "light" ? "dark" : "light");
});


function set_theme(theme) {
    html.dataset.theme = theme;
    localStorage.setItem("theme", theme);
    toggle.textContent = (theme === "dark") ? "Light" : "Dark";
}

/*MERKLISTE*/
const watchlist_button = document.querySelector("#watchlist-button")
const watchlist = document.querySelector("#watchlist")

watchlist_button.addEventListener("click", () => {
    watchlist.classList.toggle("open");
    watchlist_button.classList.toggle("pressed");
})

document.addEventListener("click", (e) => {
    const button = e.target.closest("[data-id]");
    if (!button) return;

    e.stopPropagation()
    edit_watchlist(button.dataset.id, button.dataset.title)
})

function get_watchlist(){
    return JSON.parse(localStorage.getItem("watchlist")) ?? {}
}

function edit_watchlist(projekt_ID, projekt_titel){
    const list = get_watchlist();

    if (list[projekt_ID]){
        delete list[projekt_ID];
    } else {
        list[projekt_ID] = projekt_titel
    }

    localStorage.setItem("watchlist",  JSON.stringify(list))
    update_watchlist()
}

function update_watchlist(){
    const list = get_watchlist()
    const entries = Object.entries(list)

    if (entries.length === 0){
        watchlist.innerHTML = `<p class="watchlist-empty">Kein Projekt in der Merkliste</p>`
    } else {
        watchlist.innerHTML = entries.map(([id, title]) => 
            `<div class="watchlist-entry">` + 
            `<span><a href="detail.html?projekt_ID=${id}">${title}</a></span>` +
            `<button data-id="${id}">X</button>` +
            `</div>`).join("");
        }
    
    document.querySelectorAll(".heart").forEach(heart => {
        const is_saved = Boolean(list[heart.dataset.id])

        heart.textContent = is_saved ? "♥" : "♡"
        heart.classList.toggle("active", is_saved)
    })
}

update_watchlist()


function decode_text(text){
    const decoded_text = document.createElement("textarea")
    decoded_text.innerHTML = text
    return decoded_text.value
}

/*STARTSEITE*/
const startseite_projectlists = document.querySelector("#startseite-projectlists")
const projectlists = document.querySelectorAll(".projectlist");

const hero_video = document.querySelector("#hero_video")
const hero_description = document.querySelector("#hero_description")

const ca = document.querySelector("#projects-ca")
const film = document.querySelector("#projects-film")
const im = document.querySelector("#projects-im")
const game = document.querySelector("#projects-game")
const tv = document.querySelector("#projects-tv")
const vfx = document.querySelector("#projects-vfx")

const containers = [ca, film, im, game, tv, vfx]

if (startseite_projectlists){
    containers.forEach(container => {
        search_startseite_projects(container, container.id.substr(9))
    })

    search_hero_project()
}

function getRandomInt(max) {
    return Math.floor(Math.random() * max);
}

async function search_hero_project() {
    try{
        const response = await fetch(`${URL_BASE}/select_projekt_random`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`)
        }

        const projects = await response.json();

        add_hero_video(projects[0].projekt_ID)
        add_hero_description(projects[0].projekt_ID)
    } catch(error) {
        console.error("Fehler beim Hero-Projekt: ", error)
        hero_video.innerHTML = `<p class="load-error">Projekt konnte nicht geladen werden.</p>`
        hero_description.innerHTML = ""
    }
}

async function add_hero_video(projekt_ID){
    try{
        const response = await fetch(`${URL_BASE}/generateVideoSources?projektID=${projekt_ID}`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`);
        }

        const data = await response.json()
        const video_url = (data.length && data[0].sources && data[0].sources.length) ? data[0].sources[0].src : null
        
        if (video_url){
            const video = document.createElement("video")
            video.src = video_url
            video.controls = true
            video.autoplay = true
            video.muted = true
            hero_video.appendChild(video)
        } else {
            const div = document.createElement("div")
            div.className = "no-video"
            div.textContent = "Zu diesem Projekt gibt es kein Video."
            hero_video.appendChild(div)
        }
    } catch (error){
        console.error("Fehler beim Video: ", error)
        hero_video.innerHTML = `<p class="load-error">Video konnte nicht geladen werden</p>`
    }
}

async function add_hero_description(projekt_ID){
    try{
        const response = await fetch(`${URL_BASE}/one_specific_video?projekt_ID=${projekt_ID}`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`);
        }

        const data = await response.json()
        if (!data.length){
            throw new Error("Keine Beschreibung vorhanden")
        }
        const description = data[0]

        const title_text = decode_text(description.projekt_titel)

        const title = document.createElement("div");
        title.id = "hero_titel";
        title.textContent = title_text
        hero_description.append(title)

        const semester = document.createElement("div")
        semester.id = "hero_semester"
        semester.textContent = description.semester
        hero_description.append(semester)

        const text = document.createElement("div");
        text.id = "hero_text";
        if (description.beschreibung === " ") {
            text.textContent = description.untertitel
        } else {
            text.textContent = description.beschreibung
        }
        
        hero_description.append(text)
                
        const button = document.createElement("button")
        button.className = "hero-project-button"
        button.textContent = "Zum Projekt"
        button.addEventListener("click", (e) => {
            window.location.href = `detail.html?projekt_ID=${description.projekt_ID}`
        })
        hero_description.append(button)

        const heart = document.createElement("button")
        heart.className = "heart"
        heart.textContent = "♡"
        heart.dataset.id = description.projekt_ID
        heart.dataset.title = title_text
        hero_description.append(heart)
        update_watchlist()
    } catch (error){
        console.error("Fehler bei der Beschreibung: ", error)
        hero_description.innerHTML = `<p class="load-error">Beschreibung konnte nicht geladen werden</p>`
    }
}

async function search_startseite_projects(container_dom, container) {
    try{
        const response = await fetch(`${URL_BASE}/select_projekt_${container}`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`)
        }

        const projects = await response.json()
        add_startseite_projects(container_dom, container, projects)
    } catch(error) {
        console.error("Fehler bei der Kategorie: ", error)
        container_dom.innerHTML = `<p class="load-error">Kategorie konnte nicht geladen werden.</p>`
    }
}

function add_startseite_projects(container_dom, container, projects){
    try{
        const length = projects.length
        let number_container = []

        while (number_container.length < 6) {
            const random_number = getRandomInt(length)

            if (!number_container.includes(random_number)) {
                number_container.push(random_number)
            }
        }

        for(let i=0; i<6 ; i++) {
            const project_number = number_container[i];

            const project = projects[project_number]
            const div = document.createElement("div");
            div.className = "project";
            div.dataset.projektID = project.projekt_ID;

            const img_url = `https://hdm-stuttgart.de/mediathek/stage_mediafiles` +
            `/${project.projekt_ID}/medianight_web/klein.jpg`;

            const title = decode_text(project.projekt_titel)
            
            div.innerHTML = `<img src="${img_url}" class="project-img" alt="${title}">` +
            `<p class="project-text">${title}</p>` +
            `<button class="heart" data-id="${project.projekt_ID}" data-title="${title}">♡</button>`

            container_dom.appendChild(div)
        }
        update_watchlist()
    } catch {
        console.error("Ein Fehler ist aufgetreten.")
    }
}

if (projectlists){ 
    projectlists.forEach(projectlist => {
        projectlist.addEventListener("click", (e) => {
            if (e.target.closest(".heart")) return;

            const item = e.target.closest(".project");
            if (!item) return;

            const projekt_ID = item.dataset.projektID
            window.location.href = `detail.html?projekt_ID=${projekt_ID}`
        }) 
    });
}

/*SEARCH SEITE*/

const search = document.querySelector(".search-bar")
const resultsContainer = document.querySelector(".search-results")

if (search){
    search.addEventListener("input", () => {
        const searchstring = search.value.toLowerCase().trim()

        if (searchstring.length === 0){
            resultsContainer.innerHTML = "";
            return
        }

        search_projects(searchstring)
    })
}

async function search_projects(searchstring){
    try{
        const response = await fetch(`${URL_BASE}/suche/suche?suchtext=${encodeURIComponent(searchstring)}`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`);
        }

        const projects = await response.json()

        if (search.value.toLowerCase().trim() !== searchstring) return;

        add_projects(projects)
    } catch (error){
        console.error("Fehler bei der Suche: ", error)
        resultsContainer.innerHTML = `<p class="no-results">Suche fehlgeschlagen.</p>`
    }
}

function add_projects(projects){
    resultsContainer.innerHTML = "";

    if (projects.length === 0){
        resultsContainer.innerHTML = `<p class="no-results">Keine Projekte gefunden.</p>`
        return
    }

    projects.forEach(project => {
        const div = document.createElement("div");
        div.className = "project";
        div.dataset.projektID = project.projekt_ID;

        const img_url = `https://hdm-stuttgart.de/mediathek/stage_mediafiles` +
        `/${project.projekt_ID}/medianight_web/klein.jpg`;

        const title = decode_text(project.projekt_titel)
        
        div.innerHTML = `<img src="${img_url}" class="project-img" alt="${title}">` +
        `<p class="project-text">${title}</p>` +
        `<p class="project-semester">${project.medianight_semester}</p>` +
        `<button class="heart" data-id="${project.projekt_ID}" data-title="${title}">♡</button>`

        resultsContainer.appendChild(div)
    });
    update_watchlist()
}

const searchprojectlist = document.querySelector(".search-results");

if (searchprojectlist){
    searchprojectlist.addEventListener("click", (e) => {
        if (e.target.closest(".heart")) return;

        const item = e.target.closest(".project");
        if (!item) return;

        const projekt_ID = item.dataset.projektID
        window.location.href = `detail.html?projekt_ID=${projekt_ID}`
    });
}

/*DETAIL SEITE*/
const detaildescription = document.querySelector("#detail_description")
const projekt_ID = new URLSearchParams(window.location.search).get(`projekt_ID`)
const detailvideo = document.querySelector("#detail_video")


if (projekt_ID){
    load_video(projekt_ID)
    load_description(projekt_ID)
}

async function load_video(projekt_ID){
    try{
        const response = await fetch(`${URL_BASE}/generateVideoSources?projektID=${projekt_ID}`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`);
        }

        const data = await response.json()
        const video_url = (data.length && data[0].sources && data[0].sources.length) ? data[0].sources[0].src : null
        
        if (video_url){
            const video = document.createElement("video")
            video.src = video_url
            video.controls = true
            video.autoplay = true
            video.muted = true
            detailvideo.append(video)
        } else {
            const div = document.createElement("div")
            div.className = "no-video"
            div.textContent = "Zu diesem Projekt gibt es kein Video."
            detailvideo.appendChild(div)
        }
    } catch (error){
        console.error("Fehler beim Video: ", error)
        detailvideo.innerHTML = `<p class="load-error">Video konnte nicht geladen werden</p>`
    }
}

async function load_description(projekt_ID){
    try{
        const response = await fetch(`${URL_BASE}/one_specific_video?projekt_ID=${projekt_ID}`)

        if (!response.ok){
            throw new Error(`API-Fehler: ${response.status}`);
        }

        const data = await response.json()
        if (!data.length){
            throw new Error("Keine Beschreibung vorhanden")
        }
        const description = data[0]

        const title_text = decode_text(description.projekt_titel)

        const title = document.createElement("div");
        title.id = "detail_title";
        title.textContent = title_text
        detaildescription.append(title)

        const semester_text = document.createElement("div")
        semester_text.id = "detail_semester"

        const semester = document.createElement("span");
        semester.textContent = description.semester

        const studiengang = document.createElement("span");
        studiengang.textContent = description.studiengaenge

        semester_text.append(semester, studiengang)
        detaildescription.append(semester_text)

        const team = document.createElement("div");
        team.id = "detail_team";
        const members = description.team.split(",").map(name => name.trim());
        team.innerHTML = `<div id="team-text">Team</div> <p>${members.map(name => `<li>${name}</li>`).join("")}</p>`;
        detaildescription.append(team);

        const text = document.createElement("div");
        text.id = "detail_text";
        if (description.beschreibung === " ") {
            text.textContent = description.untertitel
        } else {
            text.textContent = description.beschreibung
        }
        detaildescription.append(text);

        const heart = document.createElement("button")
        heart.className = "heart"
        heart.textContent = "♡"
        heart.dataset.id = description.projekt_ID
        heart.dataset.title = title_text
        detaildescription.append(heart)
        update_watchlist()
    } catch (error){
        console.error("Fehler bei der Beschreibung: ", error)
        detaildescription.innerHTML = `<p class="load-error">Beschreibung konnte nicht geladen werden</p>`
    }
}
