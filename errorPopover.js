import { LightningElement, api } from 'lwc';

export default class ErrorPopover extends LightningElement {
    @api title;
    @api messageBody;
    @api errors = [];

    isOpen = false;
    showErrorIcon = false;

    @api
    set visible(value) {
        this.isOpen = value;
        this.showErrorIcon = value;
    }
    get visible() {
        return this.isOpen;
    }

    handleToggle() {
        this.isOpen = !this.isOpen;
    }

    handleClose() {
        this.isOpen = false;
        this.dispatchEvent(new CustomEvent('close'));
    }
}