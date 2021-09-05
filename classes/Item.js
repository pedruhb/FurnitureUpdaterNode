module.exports = class Item {

    constructor(id, classname, furniline, revision, name, description, x, y, colors, allowstack, allowsit, allowlay) {
        this.id = id;
        this.classname = classname;
        this.furniline = furniline;
        this.revision = revision;
        this.name = name;
        this.description = description;
        this.x = x;
        this.y = y;
        this.colors = colors;
        this.allowstack = Number(allowstack);
        this.allowsit = Number(allowsit);
        this.allowlay = Number(allowlay);
    }
}
