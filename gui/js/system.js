const electron = require('@electron/remote');
const { ipcRenderer } = require('electron');
var settings, atualFurniline;

function menuConfig() {
    location.href = "Config.html";
}

function menuAbout() {
    location.href = "About.html";
}

function menuHome() {
    location.href = "Home.html";
}

function closeApp() {
    electron.getCurrentWindow().close();
}

function minimizeApp() {
    electron.getCurrentWindow().minimize();
}

function addItems() {
    ipcRenderer.send("addItems", atualFurniline);
}

function openItems(furniline) {
    document.getElementById("AddItemsBottom").style.display = "";
    console.log("OPEN " + furniline);
    ipcRenderer.send("getItemsByFurniline", furniline);
    atualFurniline = furniline
}

function addItemToList(classname, revision, iconUrl) {
    document.getElementById('boxItems').insertAdjacentHTML('beforeend', '<div class="col-1 itemFurni" title="' + classname + '" style="cursor: pointer" onclick="openItemInfo(\'' + classname + '\')">' +
        '<img src="' + iconUrl.replace("%revision%", revision).replace("%classname%", classname).replace("*", "_") + '">' +
        '</div>');
}

function openItemInfo(classname) {
    ipcRenderer.send("OpenItemInfo", classname);
}

function saveSettings() {
    var mysqlSettings = {};
    var pathSettings = {};
    var urlSettings = {};
    mysqlSettings.hostname = document.getElementById("mysqlHost").value;
    mysqlSettings.port = document.getElementById("mysqlPort").value;
    mysqlSettings.username = document.getElementById("mysqlUser").value;
    mysqlSettings.password = document.getElementById("mysqlPassword").value;
    mysqlSettings.database = document.getElementById("mysqlDatabase").value;
    mysqlSettings.furniQuery = document.getElementById("mysqlFurnitureQuery").value;
    mysqlSettings.itemQuery = document.getElementById("mysqlItemQuery").value;
    mysqlSettings.pageQuery = document.getElementById("mysqlPageQuery").value;
    mysqlSettings.updateIdQuery = document.getElementById("mysqlUpdateIdQuery").value;
    pathSettings.swf = document.getElementById("swfPath").value;
    pathSettings.icon = document.getElementById("iconPath").value;
    pathSettings.furnidata = document.getElementById("furnidataPath").value;
    urlSettings.furnidata = document.getElementById("furnidataUrl").value;
    urlSettings.swf = document.getElementById("furnitureUrl").value;
    urlSettings.icon = document.getElementById("furnitureIconUrl").value;
    ipcRenderer.send("saveSettings", { urlSettings: urlSettings, pathSettings: pathSettings, mysqlSettings: mysqlSettings });
}

/* IPC Renderer */
ipcRenderer.on('loadItems', function (evt, message, iconUrl) {
    document.getElementById('boxItems').innerHTML = "";
    for (i = 0; message.roomItems.length > i; i++)
        addItemToList(message.roomItems[i].classname, message.roomItems[i].revision, iconUrl);
    for (i = 0; message.wallItems.length > i; i++)
        addItemToList(message.wallItems[i].classname, message.wallItems[i].revision, iconUrl);
    document.getElementById("floorItemsString").innerText = "Floor Items: " + message.roomItems.length;
    document.getElementById("wallitemsString").innerText = "Wall Items: " + message.wallItems.length;
    document.getElementById("totalItemsString").innerText = "Total Items: " + (message.wallItems.length + message.roomItems.length);

});

ipcRenderer.on("setStatus", function (evt, status) {
    document.getElementById("actionSpanId").innerText = status;
});

ipcRenderer.on("setStatus", function (evt, status) {
    document.getElementById("actionSpanId").innerText = status;
});

ipcRenderer.on("setSettings", function (evt, rsettings) {
    settings = rsettings;
    if (pageName == "Config") {
        document.getElementById("mysqlHost").value = settings.mysqlSettings.hostname;
        document.getElementById("mysqlPort").value = settings.mysqlSettings.port;
        document.getElementById("mysqlUser").value = settings.mysqlSettings.username;
        document.getElementById("mysqlPassword").value = settings.mysqlSettings.password;
        document.getElementById("mysqlDatabase").value = settings.mysqlSettings.database;
        document.getElementById("mysqlFurnitureQuery").value = settings.mysqlSettings.furniQuery;
        document.getElementById("mysqlItemQuery").value = settings.mysqlSettings.itemQuery;
        document.getElementById("mysqlPageQuery").value = settings.mysqlSettings.pageQuery;
        document.getElementById("mysqlUpdateIdQuery").value = settings.mysqlSettings.updateIdQuery;
        /* Path Settings */
        document.getElementById("swfPath").value = settings.pathSettings.swf;
        document.getElementById("iconPath").value = settings.pathSettings.icon;
        document.getElementById("furnidataPath").value = settings.pathSettings.furnidata;
        /* URL Settings */
        document.getElementById("furnidataUrl").value = settings.urlSettings.furnidata;
        document.getElementById("furnitureUrl").value = settings.urlSettings.swf;
        document.getElementById("furnitureIconUrl").value = settings.urlSettings.icon;
    }
});

ipcRenderer.on("addFurnilineMenu", function (evt, furniline, itemsCount) {
    if (furniline == null || furniline.length == 0) itemName = "SEM NOME"; else itemName = furniline;
    var novoitem = '<div class="row"><div class="col" style="overflow: hidden; cursor:pointer" onclick="openItems(\'' + furniline + '\')">' +
        '    <div id="furnilineItem">' +
        '        <svg class="Retngulo_16" style="margin-left: -7px;margin-top: 2px;">' +
        '            <rect id="Retngulo_16" rx="10" ry="10" x="0" y="0" width="155" height="23">' +
        '           </rect>' +
        '        </svg>' +
        '        <div id="vaporwave" style="margin-top: -147px;">' +
        '            <span>' + itemName + ' - ' + itemsCount + '</span>' +
        '        </div>' +
        '        <svg class="Icon_awesome-arrow-alt-circle-" viewBox="0.563 0.563 13.313 13.313"' +
        '            style="margin-top: -43px;margin-left: 130px;">' +
        '            <path id="Icon_awesome-arrow-alt-circle-"' +
        '                d="M 7.218879699707031 0.5625 C 10.89599323272705 0.5625 13.87525939941406 3.541766881942749 13.87525939941406 7.218879699707031 C 13.87525939941406 10.89599323272705 10.89599323272705 13.87525939941406 7.218879699707031 13.87525939941406 C 3.541766881942749 13.87525939941406 0.5625 10.89599323272705 0.5625 7.218879699707031 C 0.5625 3.541766881942749 3.541766881942749 0.5625 7.218879699707031 0.5625 Z M 4.105411529541016 8.399850845336914 L 7.218879699707031 8.399850845336914 L 7.218879699707031 10.30282402038574 C 7.218879699707031 10.59001445770264 7.567803382873535 10.73495197296143 7.769104957580566 10.53096580505371 L 10.83694458007812 7.447021484375 C 10.96309375762939 7.32087230682373 10.96309375762939 7.119570732116699 10.83694458007812 6.99342155456543 L 7.769104957580566 3.906793832778931 C 7.565118789672852 3.702807903289795 7.218879699707031 3.847745180130005 7.218879699707031 4.134935855865479 L 7.218879699707031 6.037909507751465 L 4.105411529541016 6.037909507751465 C 3.928266286849976 6.037909507751465 3.783329010009766 6.182846069335938 3.783329010009766 6.359992027282715 L 3.783329010009766 8.077767372131348 C 3.783329010009766 8.254912376403809 3.928266286849976 8.399850845336914 4.105411529541016 8.399850845336914 Z">' +
        '            </path>' +
        '        </svg>' +
        '    </div>' +
        '</div></div>';
    document.getElementById('menuItems').insertAdjacentHTML('beforeend', novoitem);
});

/* OnLoad Functions */
window.addEventListener("load", function (event) {

    ipcRenderer.send("getCurrentStatus");
    ipcRenderer.send("getSettings");

    switch (pageName) {
        case "Principal":
            ipcRenderer.send("loadItems");
            break;
    }
});