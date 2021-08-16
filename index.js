const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
var currentStatus, configData;
const axios = require('axios');
require('@electron/remote/main').initialize();
const Item = require('./classes/Item');
const Furniline = require('./classes/Furniline');
const appPath = app.getPath('userData');
const { readFileSync, writeFile, existsSync } = require('fs');
var currentStatus, configData;
var Furnilines = [];

if (!existsSync(path.join(appPath, '/configuration.json'))) {
    createDefaultConfig();
} else {
    configData = require(path.join(appPath, '/configuration.json'));
    console.log("Loading configuration file from " + path.join(appPath, '/configuration.json'));
}

function createDefaultConfig() {
    console.log("Creating default configuration file.");
    configData = { urlSettings: { swf: "https://images.habbo.com/dcr/hof_furni/%revision%/%classname%.swf", icon: "https://images.habbo.com/dcr/hof_furni/%revision%/%classname%_icon.png", furnidata: "https://www.habbo.com/gamedata/furnidata_json/1" }, pathSettings: { swf: "C:/test/swf/dcr/hof_furni/", icon: "C:/test/swf/dcr/hof_furni/icons/", furnidata: "C:/test/swf/gamedata/furnidata.xml" }, mysqlSettings: { hostname: "localhost", port: 3306, username: "root", password: "123456", database: "habbo", furniQuery: "INSERT INTO items_base....", itemQuery: "INSERT INTO catalog_items...", pageQuery: "INSERT INTO catalog_pages...." } };
    writeFile(path.join(appPath, '/configuration.json'), JSON.stringify(configData), function (error) { console.log(error) });
}

function getFurnidata() {
    setAction("Loading furnidata.json file...");
    axios.get(configData.urlSettings.furnidata).then(resp => {
        setAction("Processing furnidata.json file...");
        processItems(resp.data);
    }).catch(
        function (error) {
            console.log(error);
            setAction("Error loading furnidata.json");
            errorAlert("AlertFurnidataError");
        }
    );
}

function processItems(value) {
    try {
        var roomItemsAmount = Object.keys(value.roomitemtypes.furnitype).length;
        var wallItemsAmount = Object.keys(value.wallitemtypes.furnitype).length;
        for (var i = 0; i < roomItemsAmount; i++) {
            item = value.roomitemtypes.furnitype[i];
            var line = Furnilines.find(x => x.furniline === item.furniline);
            if (line == null) {
                Furnilines.push(new Furniline(item.furniline));
            }
            Furnilines.find(x => x.furniline === item.furniline).roomItems.push(new Item(item.id, item.classname, item.furniline, item.revision, item.name, item.description, item.xdim, item.ydim, item.partcolors));
        }
        for (var i = 0; i < wallItemsAmount; i++) {
            item = value.wallitemtypes.furnitype[i];
            var line = Furnilines.find(x => x.furniline === item.furniline);
            if (line == null) {
                Furnilines.push(new Furniline(item.furniline));
            }
            Furnilines.find(x => x.furniline === item.furniline).wallItems.push(new Item(item.id, item.classname, item.furniline, item.revision, item.name, item.description));
        }
        for (var i = 0; Furnilines.length > i; i++) {
            mainWindow.send("addFurnilineMenu", Furnilines[i].furniline);
        }
        setAction("Ready! " + (roomItemsAmount + wallItemsAmount) + " items loaded in " + Furnilines.length + " furnilines!");
    } catch {
        console.log(error);
        setAction("Error parsing furnidata.json");
        errorAlert("AlertFurnidataError");
    }
}

function getitemByClassname(classname) {
    for (var i = 0; Furnilines.length > i; i++) {
        for (var e = 0; Furnilines[i].roomItems.length > e; e++)
            if (Furnilines[i].roomItems[e].classname == classname)
                return Furnilines[i].roomItems[e];
        for (var e = 0; Furnilines[i].wallItems.length > e; e++)
            if (Furnilines[i].wallItems[e].classname == classname)
                return Furnilines[i].wallItems[e];
    }
}

function errorAlert(file) {
    errorWindow = new BrowserWindow({
        width: 226,
        height: 184,
        titleBarStyle: 'hiddenInset',
        autoHideMenuBar: true,
        show: false,
        frame: false,
        transparent: true,
        resizable: false,
        titleBarOverlay: true,
        parent: mainWindow,
        modal: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        }
    });
    errorWindow.loadFile(path.join(__dirname, '/gui/' + file + '.html'));
    errorWindow.once('ready-to-show', () => {
        errorWindow.show();
    });
}

ipcMain.on("getItemsByFurniline", (event, furniline) => {
    event.reply("loadItems", Furnilines.find(x => x.furniline === furniline));
});

ipcMain.on("getSettings", (event) => {
    event.reply("setSettings", JSON.parse(readFileSync(path.join(appPath, '/configuration.json'), 'utf8')));
})

ipcMain.on("saveSettings", (event, json) => {
    configData = json;
    writeFile(path.join(appPath, '/configuration.json'), JSON.stringify(json), function (callback) { });
    event.reply("setSettings", json);
    setAction("Settings saved!");
});

ipcMain.on("closeApp", () => {
    app.exit(0);
});

ipcMain.on("OpenItemInfo", (event, classname) => {
    itemView = new BrowserWindow({
        width: 226,
        height: 184,
        titleBarStyle: 'hiddenInset',
        autoHideMenuBar: true,
        show: false,
        frame: false,
        transparent: true,
        resizable: false,
        titleBarOverlay: true,
        parent: mainWindow,
        modal: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        }
    });
    itemView.loadFile(path.join(__dirname, '/gui/ItemInfo.html'));
    itemView.once('ready-to-show', () => {
        itemView.send("loadItems", getitemByClassname(classname));
        itemView.show();
    });
});

ipcMain.on("loadItems", (event) => {
    for (var i = 0; Furnilines.length > i; i++) {
        event.reply("addFurnilineMenu", Furnilines[i].furniline);
    }
});

ipcMain.on("getCurrentStatus", (event) => {
    event.reply("setStatus", currentStatus);
});

ipcMain.on("addItems", (event) => {
    addItem = new BrowserWindow({
        width: 406,
        height: 353,
        titleBarStyle: 'hiddenInset',
        autoHideMenuBar: true,
        show: false,
        frame: false,
        transparent: true,
        resizable: false,
        titleBarOverlay: true,
        parent: mainWindow,
        modal: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        }
    });
    addItem.loadFile(path.join(__dirname, '/gui/AddItem.html'));
    addItem.once('ready-to-show', () => {
        addItem.webContents.openDevTools()
        addItem.show();
    });
});

function setAction(value) {
    console.log(`Set action: ${value}`);
    currentStatus = value;
    mainWindow.send("setStatus", currentStatus);
}

app.on('ready', () => {
    mainWindow = new BrowserWindow({
        width: 700,
        height: 650,
        titleBarStyle: 'hiddenInset',
        autoHideMenuBar: true,
        show: false,
        frame: false,
        transparent: true,
        resizable: false,
        titleBarOverlay: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        }
    })
    mainWindow.loadFile(path.join(__dirname, '/gui/Home.html'))
    mainWindow.webContents.openDevTools()
    mainWindow.once('ready-to-show', () => {
        getFurnidata();
        mainWindow.show();
    });
});