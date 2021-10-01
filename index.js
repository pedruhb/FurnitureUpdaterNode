const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
var currentStatus, configData, addItem;
const axios = require('axios');
require('@electron/remote/main').initialize();
const Item = require('./classes/Item');
const Furniline = require('./classes/Furniline');
const appPath = app.getPath('userData');
const { readFileSync, readFile, writeFile, existsSync, createWriteStream, mkdir, appendFile } = require('fs');
var Furnilines = [];
const mysql = require("mysql");
const { load } = require('cheerio');
const d = new Date();
const logFile = path.join(appPath, "/logs/", `LOG-${d.getDay()}-${d.getMonth()}-${d.getFullYear()}.txt`);

if (!existsSync(path.join(appPath, '/logs')))
    mkdir(path.join(appPath, '/logs'), function (err) {
        if (err) console.log('error', err);
    });

function log(message) {
    console.log(`[LOG] => ${message}`);
    if (existsSync(logFile)) {
        appendFile(logFile, `\n${Date()}    =>  ${message}`, function (err) {
            if (err) console.log('error', err);
        });
    } else {
        writeFile(logFile, `\n${Date()}    =>   ${message}`, function (err) {
            if (err) console.log('error', err);
        });
    }
}

function createDefaultConfig() {
    log(`Creating default configuration file in "${path.join(appPath, 'configuration.json')}"`);
    configData = { urlSettings: { swf: "https://images.habbo.com/dcr/hof_furni/%revision%/%classname%.swf", icon: "https://images.habbo.com/dcr/hof_furni/%revision%/%classname%_icon.png", furnidata: "https://www.habbo.com/gamedata/furnidata_json/1" }, pathSettings: { swf: "C:/test/swf/dcr/hof_furni/", icon: "C:/test/swf/dcr/hof_furni/icons/", furnidata: "C:/test/swf/gamedata/furnidata.xml" }, mysqlSettings: { hostname: "localhost", port: 3306, username: "root", password: "123456", database: "habbo", furniQuery: "INSERT INTO `items_base` (`sprite_id`, `public_name`, `item_name`, `type`, `width`, `length`, `allow_stack`, `allow_sit`, `allow_lay`) VALUES ('0', :name, :classname, :type, :x, :y, :allow_stack, :allow_sit, :allow_lay);", itemQuery: "INSERT INTO `catalog_items` (`item_ids`, `page_id`, `catalog_name`) VALUES (:itemid, :pageid, :name);", pageQuery: "INSERT INTO `catalog_pages` (`parent_id`, `caption`) VALUES (:parentid, :caption);", updateIdQuery: "UPDATE items_base SET sprite_id = :id WHERE id = :id" } };
    writeFile(path.join(appPath, 'configuration.json'), JSON.stringify(configData), function (error) { console.log(error) });
}

function getFurnidata() {
    try {
        log(`Loading furnidata.json file from ${configData.urlSettings.furnidata}`)
        setAction("Loading furnidata.json file...");
        axios.get(configData.urlSettings.furnidata).then(resp => {
            setAction("Processing furnidata.json file...");
            log("Processing furnidata.json file...")
            processItems(resp.data);
        }).catch(
            function (error) {
                console.log(error);
                setAction("Error loading furnidata.json");
                log(`Error loading furnidata.json => ${error}`)
                errorAlert("Error loading furnidata.json");
            }
        );
    } catch {
        setAction("Configuration.json corrupted...");
        createDefaultConfig();
        getFurnidata();
    }
}

async function downloadFiles(furniline) {
    log(`Starting files download => ${furniline}`);

    progressView = new BrowserWindow({
        width: 226,
        height: 184,
        titleBarStyle: 'hiddenInset',
        autoHideMenuBar: true,
        show: false,
        frame: false,
        transparent: true,
        resizable: false,
        titleBarOverlay: true,
        parent: addItem,
        modal: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        }
    });
    progressView.loadFile(path.join(__dirname, 'gui', 'Progress.html'));
    progressView.once('ready-to-show', () => {
        progressView.show();
    });

    for (var i = 0; Furnilines.length > i; i++) {
        for (var e = 0; Furnilines[i].roomItems.length > e; e++) {
            if (Furnilines[i].furniline != furniline) continue;
            setAction(`Downloading ${Furnilines[i].roomItems[e].classname}`);
            await downloadFile(String(configData.urlSettings.swf).replace("%revision%", Furnilines[i].roomItems[e].revision).replace("%classname%", String(Furnilines[i].roomItems[e].classname).split("*")[0]),
                path.join(String(configData.pathSettings.swf), `${String(Furnilines[i].roomItems[e].classname).split("*")[0]}.swf`));
            progressView.send("progress", String(Furnilines[i].roomItems[e].classname).split("*")[0], Furnilines[i].roomItems[e].revision, e, Furnilines[i].roomItems.length, String(configData.urlSettings.icon))

            await downloadFile(String(configData.urlSettings.icon).replace("%revision%", Furnilines[i].roomItems[e].revision).replace("%classname%", String(Furnilines[i].roomItems[e].classname).replace("*", "_")),
                path.join(String(configData.pathSettings.icon), `${String(Furnilines[i].roomItems[e].classname).replace("*", "_")}_icon.png`));
            progressView.send("progress", String(Furnilines[i].roomItems[e].classname).split("*")[0], Furnilines[i].roomItems[e].revision, e, Furnilines[i].roomItems.length, String(configData.urlSettings.icon))

        }
        for (var e = 0; Furnilines[i].wallItems.length > e; e++) {
            if (Furnilines[i].furniline != furniline) continue;
            setAction(`Downloading ${Furnilines[i].wallItems[e].classname}`);
            await downloadFile(String(configData.urlSettings.swf).replace("%revision%", Furnilines[i].wallItems[e].revision).replace("%classname%", String(Furnilines[i].wallItems[e].classname).split("*")[0]),
                path.join(String(configData.pathSettings.swf), `${String(Furnilines[i].wallItems[e].classname).split("*")[0]}.swf`));
            progressView.send("progress", String(Furnilines[i].wallItems[e].classname).replace("*", "_"), Furnilines[i].wallItems[e].revision, e, Furnilines[i].wallItems.length, String(configData.urlSettings.icon))

            await downloadFile(String(configData.urlSettings.icon).replace("%revision%", Furnilines[i].wallItems[e].revision).replace("%classname%", String(Furnilines[i].wallItems[e].classname).replace("*", "_")),
                path.join(String(configData.pathSettings.icon), `${String(Furnilines[i].wallItems[e].classname).replace("*", "_")}_icon.png`));
            progressView.send("progress", String(Furnilines[i].wallItems[e].classname).replace("*", "_"), Furnilines[i].wallItems[e].revision, e, Furnilines[i].wallItems.length, String(configData.urlSettings.icon))

        }
    }

    progressView.send("finished");
}

function getitemByClassname(classname) {
    log(`Get item ${classname}`);
    for (var i = 0; Furnilines.length > i; i++) {
        for (var e = 0; Furnilines[i].roomItems.length > e; e++)
            if (Furnilines[i].roomItems[e].classname == classname)
                return Furnilines[i].roomItems[e];
        for (var e = 0; Furnilines[i].wallItems.length > e; e++)
            if (Furnilines[i].wallItems[e].classname == classname)
                return Furnilines[i].wallItems[e];
    }
}

function processItems(value) {
    try {
        log(`Processing items...`);
        var roomItemsAmount = Object.keys(value.roomitemtypes.furnitype).length;
        var wallItemsAmount = Object.keys(value.wallitemtypes.furnitype).length;
        for (var i = 0; i < roomItemsAmount; i++) {
            item = value.roomitemtypes.furnitype[i];
            var line = Furnilines.find(x => x.furniline === item.furniline);
            if (line == null) {
                Furnilines.push(new Furniline(item.furniline));
            }
            Furnilines.find(x => x.furniline === item.furniline).roomItems.push(new Item(item.id, item.classname, item.furniline, item.revision, item.name, item.description, item.xdim, item.ydim, item.partcolors, item.canstandon, item.cansiton, item.canlayon));
        }
        for (var i = 0; i < wallItemsAmount; i++) {
            item = value.wallitemtypes.furnitype[i];
            var line = Furnilines.find(x => x.furniline === item.furniline);
            if (line == null) {
                Furnilines.push(new Furniline(item.furniline));
            }
            Furnilines.find(x => x.furniline === item.furniline).wallItems.push(new Item(item.id, item.classname, item.furniline, item.revision, item.name, item.description, null, null, null, null));
        }
        for (var i = 0; Furnilines.length > i; i++) {
            mainWindow.send("addFurnilineMenu", Furnilines[i].furniline, (Furnilines[i].roomItems.length + Furnilines[i].wallItems.length));
        }
        log(`Ready! ${(roomItemsAmount + wallItemsAmount)} items loaded in ${Furnilines.length} furnilines!`);
        setAction(`Ready! ${(roomItemsAmount + wallItemsAmount)} items loaded in ${Furnilines.length} furnilines!`);
    } catch {
        console.log(error);
        setAction("Error parsing furnidata.json");
        errorAlert("Error parsing furnidata.json");
        log(`Error parsing furnidata.json => ${error}`);
    }
}

function errorAlert(message) {
    log(`Open error alert => ${message}`);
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
    errorWindow.loadFile(path.join(__dirname, 'gui', 'AlertError.html'));
    errorWindow.once('ready-to-show', () => {
        errorWindow.show();
        errorWindow.send("setMessage", message);
    });
}

ipcMain.on("getItemsByFurniline", (event, furniline) => {
    event.reply("loadItems", Furnilines.find(x => x.furniline === furniline), String(configData.urlSettings.icon));
    log(`Load ${furniline} items.`);
});

ipcMain.on("getSettings", (event) => {
    event.reply("setSettings", JSON.parse(readFileSync(path.join(appPath, 'configuration.json'), 'utf8')));
    log(`Set settings`);
})

ipcMain.on("saveSettings", (event, json) => {
    configData = json;
    writeFile(path.join(appPath, 'configuration.json'), JSON.stringify(json), function (callback) { });
    event.reply("setSettings", json);
    setAction("Settings saved!");
    log(`Settings saved! => ${path.join(appPath, 'configuration.json')}`);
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
    itemView.loadFile(path.join(__dirname, 'gui', 'ItemInfo.html'));
    itemView.once('ready-to-show', () => {
        itemView.send("loadItems", getitemByClassname(classname), String(configData.urlSettings.icon));
        itemView.show();
    });
});

ipcMain.on("loadItems", (event) => {
    for (var i = 0; Furnilines.length > i; i++) {
        event.reply("addFurnilineMenu", Furnilines[i].furniline, (Furnilines[i].roomItems.length + Furnilines[i].wallItems.length));
    }
});

ipcMain.on("getCurrentStatus", (event) => {
    event.reply("setStatus", currentStatus);
});

ipcMain.on("startAddItems", async (event, furniline, neworexisting, selectPage, pageName, parentPageId) => {

    if (!existsSync(String(configData.pathSettings.furnidata))) {
        setAction("Checking if furnidata.xml exists...");
        errorAlert("Furnidata.xml not exists!");
        return;
    }

    const cheerio = require('cheerio');

    var resultJson = await new Promise(resolve => {
        setAction("Reading furnidata.xml...");
        log(`Reading furnidata.xml => ${String(configData.pathSettings.furnidata)}`);
        readFile(String(configData.pathSettings.furnidata), function (err, data) {
            setAction("Parsing furnidata.xml...");
            log(`Parsing furnidata.xml`)
            if (err) {
                log(`Error parser furnidata.xml => ${err}`);
                throw err;
            }
            resolve(data);
        });
    });

    var $furnidata = cheerio.load(resultJson, {
        xmlMode: true
    })

    progressView = new BrowserWindow({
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
    progressView.loadFile(path.join(__dirname, 'gui', 'Progress.html'));
    progressView.once('ready-to-show', () => {
        progressView.show();
    });

    log(`Add items => FL: ${furniline} / NoE: ${neworexisting} / SP: ${selectPage} / PN: ${pageName} / PID: ${parentPageId}`)
    await downloadFiles(furniline);

    /* MySQL Connection */
    setAction("MySQL Connection....");
    var mySqlCon = mysql.createConnection({
        host: configData.mysqlSettings.hostname,
        port: configData.mysqlSettings.port,
        user: configData.mysqlSettings.username,
        database: configData.mysqlSettings.database,
        password: configData.mysqlSettings.password
    });
    mySqlCon.connect();

    mySqlCon.config.queryFormat = function (query, values) {
        if (!values) return query;
        return query.replace(/\:(\w+)/g, function (txt, key) {
            if (values.hasOwnProperty(key)) {
                return this.escape(values[key]);
            }
            return txt;
        }.bind(this));
    };

    mySqlCon.query('SELECT 1', function (error) {
        if (error) {
            setAction("MySQL Error!");
            errorAlert("MySQL Error!");
            log(`MySQL Error => ${error}`);
            return false;
        } else {
            setTimeout(() => {
                mySqlCon.query("SELECT 1+1");
            }, 1000);
        }
    });

    /* Catalog Page */
    if (neworexisting == "1") {
        pageId = parseInt(selectPage);
    } else {
        /* Create page and get the id */
        pageId = await new Promise(resolve => {
            setAction("Creating catalog page...");
            log(`Creating catalog_page => ${pageName}`)
            mySqlCon.query(String(configData.mysqlSettings.pageQuery), { caption: pageName, parentid: parentPageId }, function (error, results) {
                if (error) {
                    log(`Creating page error => ${error}`);
                    throw error;
                }
                resolve(results.insertId)
            });
        });
    }

    /* Start Room */
    for (var i = 0; Furnilines.length > i; i++) {
        for (var e = 0; Furnilines[i].roomItems.length > e; e++) {
            if (Furnilines[i].furniline != furniline) continue;

            progressView.send("progress", Furnilines[i].roomItems[e].classname, Furnilines[i].roomItems[e].revision, e, Furnilines[i].roomItems.length, String(configData.urlSettings.icon))

            /* Insert items_base and get the id */
            baseItemId = await new Promise(resolve => {
                mySqlCon.query(String(configData.mysqlSettings.furniQuery), { name: Furnilines[i].roomItems[e].name, classname: Furnilines[i].roomItems[e].classname, type: "s", x: Furnilines[i].roomItems[e].x, y: Furnilines[i].roomItems[e].y, allow_stack: Furnilines[i].roomItems[e].allowstack, allow_sit: 0, allow_sit: Furnilines[i].roomItems[e].allowsit, allow_lay: Furnilines[i].roomItems[e].allowlay }, function (error, results) {
                    if (error) {
                        log(`Insert in items_base error! => ${error}`);
                        throw error;
                    }
                    resolve(results.insertId)
                });
            });

            /* Set the sprite_id */
            mySqlCon.query(String(configData.mysqlSettings.updateIdQuery), { id: baseItemId }, function (error) {
                if (error) {
                    log(`Set sprite_id error => ${error}`);
                    throw error;
                }
            });

            /* Insert in catalog_items */
            mySqlCon.query(String(configData.mysqlSettings.itemQuery), { itemid: baseItemId, pageid: pageId, name: Furnilines[i].roomItems[e].classname }, function (error) {
                if (error) {
                    log(`Erro inserting catalog_items => ${error}`);
                    throw error;
                }
            });

            setAction(`Add room item ${Furnilines[i].roomItems[e].classname}`);

            /* Add to XML */
            xml = `<furnitype id="${baseItemId}" classname="${Furnilines[i].roomItems[e].classname}"><name>${Furnilines[i].roomItems[e].name}</name><description>${Furnilines[i].roomItems[e].description}</description><partcolors>`;
            try {
                for (var a = 0; a < Furnilines[i].roomItems[e].colors.color.length; a++) {
                    xml += `<color>${Furnilines[i].roomItems[e].colors.color[a]}</color>`;
                }
            } catch { }
            xml += `</partcolors><adurl></adurl><offerid>-1</offerid><rentofferid></rentofferid><rentbuyout></rentbuyout></furnitype>\n`;

            $furnidata('roomitemtypes').append(xml);

        }
        for (var e = 0; Furnilines[i].wallItems.length > e; e++) {
            if (Furnilines[i].furniline != furniline) continue;

            progressView.send("progress", Furnilines[i].wallItems[e].classname, Furnilines[i].wallItems[e].revision, e, Furnilines[i].wallItems.length, String(configData.urlSettings.icon))

            /* Insert items_base and get the id */
            baseItemId = await new Promise(resolve => {
                mySqlCon.query(String(configData.mysqlSettings.furniQuery), { name: Furnilines[i].wallItems[e].name, classname: Furnilines[i].wallItems[e].classname, type: "i", x: 0, y: 0, allow_stack: 0, allow_sit: 0, allow_sit: 0, allow_lay: 0 }, function (error, results) {
                    if (error) {
                        log(`Insert in items_base error! => ${error}`);
                        throw error;
                    }
                    resolve(results.insertId)
                });
            });

            /* Set the sprite_id */
            mySqlCon.query(String(configData.mysqlSettings.updateIdQuery), { id: baseItemId }, function (error) {
                if (error) {
                    log(`Set sprite_id error => ${error}`);
                    throw error;
                }
            });

            /* Insert in catalog_items */
            mySqlCon.query(String(configData.mysqlSettings.itemQuery), { itemid: baseItemId, pageid: pageId, name: Furnilines[i].wallItems[e].classname }, function (error) {
                if (error) {
                    log(`Erro inserting catalog_items => ${error}`);
                    throw error;
                }
            });

            setAction(`Add wall item ${Furnilines[i].wallItems[e].classname}`);

            /* Add to XML */
            xml = `<furnitype id="${baseItemId}" classname="${Furnilines[i].wallItems[e].classname}"><name>${Furnilines[i].wallItems[e].name}</name><description>${Furnilines[i].wallItems[e].description}</description><adurl></adurl><offerid>-1</offerid><rentofferid></rentofferid><rentbuyout></rentbuyout></furnitype>\n`;
            $furnidata('wallitemtypes').append(xml);
        }
    }

    log(`Saving furnidata.xml in ${String(configData.pathSettings.furnidata)}`);
    setAction(`Saving furnidata.xml...`);

    writeFile(String(configData.pathSettings.furnidata), $furnidata.xml(), (err) => {
        if (err) {
            log(`Error saving furnidata.xml => ${err}`);
            throw err;
        }
    });

    progressView.send("finished");
    setAction(`Finished!`);
    log("Finished items.");

});

async function downloadFile(url, filepath) {
    try {
        //log(`Downloading ${url} => ${filepath}.`);
        await axios({
            method: "get",
            url: url,
            responseType: "stream"
        }).then(function (response) {
            response.data.pipe(createWriteStream(filepath));
        }).catch(
            function (error) {
                log(`Download error: ${error}`);
                console.log(error);
            }
        );
    } catch (e) {
        log(`Download error: ${e}`)
        console.log(e);
    }
}

function countFurnilineFurnis(furniline) {
    return Furnilines.find(x => x.furniline === furniline).wallItems.length + Furnilines.find(x => x.furniline === furniline).roomItems.length;
}
ipcMain.on("addItems", (event, furniline) => {
    log(`Starting add items ${furniline}`);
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
    addItem.loadFile(path.join(__dirname, 'gui', 'AddItem.html'));
    addItem.once('ready-to-show', () => {
        addItem.send("setname", furniline, countFurnilineFurnis(furniline));
        //addItem.webContents.openDevTools();
        log("Loading catalog_pages...");
        var mySqlCon = mysql.createConnection({
            host: configData.mysqlSettings.hostname,
            port: configData.mysqlSettings.port,
            user: configData.mysqlSettings.username,
            database: configData.mysqlSettings.database,
            password: configData.mysqlSettings.password
        });
        mySqlCon.connect();
        mySqlCon.on('error', function (e) { log("MySQL Error: " + e) });
        mySqlCon.query('SELECT * FROM catalog_pages ORDER BY id DESC', function (error, results) {
            if (error) {
                errorAlert("MySQL Error!");
                return false;
            } else {
                addItem.send("addCatalogPage", results);
            }
        });
        mySqlCon.end();
        addItem.show();
    });
});

function setAction(value) {
    log(`Set action: ${value}`);
    currentStatus = value;
    mainWindow.send("setStatus", currentStatus);
}

app.on('ready', () => {
    log("Program started!");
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
    mainWindow.loadFile(path.join(__dirname, 'gui', 'Home.html'))
    //mainWindow.webContents.openDevTools()
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        if (!existsSync(path.join(appPath, 'configuration.json'))) {
            createDefaultConfig();
            setAction("Creating configuration.json...");
        } else {
            setAction("Loading configuration.json...");
            load(`Loading configuration.json...`)
            configData = require(path.join(appPath, 'configuration.json'));
        }
        getFurnidata();
    });
});
