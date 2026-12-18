# Error Popover in a Salesforce Lightning Modal

A reusable **`c-error-popover`** example integrated with a **`LightningModal`** and **`lightning-record-edit-form`** to create or edit Salesforce **Account** records.
<img width="833" height="373" alt="msedge_yjI6Qq4ArT" src="https://github.com/user-attachments/assets/57656198-b35d-4502-831c-01f88c4b7215" />

The modal keeps the form in its body and places the error popover immediately **to the left of Cancel**, followed by **Save**, in its footer. Only the **modal CSS** sets the footer's alignment; the existing `errorPopover` implementation does not need changes.

## Features

- Create an Account, or edit an existing Account by passing a `recordId`.
- Validate the demo's required fields: **Account Name** and **Phone**.
- Show an error popover near the footer actions when required values are empty.
- Display record-level and field-level errors returned by Salesforce.
- Close the modal and return the saved record ID after success.

> **Note:** Phone is required for this demonstration, not because the standard Account Phone field is universally required.

## Component structure

```text
force-app/main/default/lwc/
├── errorPopover/             # Existing reusable component
│   ├── errorPopover.html
│   ├── errorPopover.js
│   └── errorPopover.css
├── accountRecordModal/       # Example modal
│   ├── accountRecordModal.html
│   ├── accountRecordModal.js
│   ├── accountRecordModal.css
│   └── accountRecordModal.js-meta.xml
└── accountFormDemo/          # Optional launcher
    ├── accountFormDemo.html
    ├── accountFormDemo.js
    └── accountFormDemo.js-meta.xml
```

## 1. Example modal

### `accountRecordModal.html`

```html
<template>
    <lightning-modal-header label={modalTitle}>
    </lightning-modal-header>

    <lightning-modal-body>
        <lightning-record-edit-form
            object-api-name="Account"
            record-id={recordId}
            onerror={handleError}
            onsuccess={handleSuccess}
            onchange={handleChange}>

            <div class="slds-p-around_medium">
                <lightning-input-field
                    field-name="Name"
                    data-required="true"
                    data-label="Account Name"
                    required>
                </lightning-input-field>

                <lightning-input-field
                    field-name="Phone"
                    data-required="true"
                    data-label="Phone"
                    required>
                </lightning-input-field>

                <lightning-input-field field-name="Website">
                </lightning-input-field>

                <lightning-input-field field-name="Industry">
                </lightning-input-field>
            </div>

            <!-- Native submit button, triggered from the modal footer -->
            <button
                type="submit"
                class="slds-hide"
                data-id="submitButton">
            </button>
        </lightning-record-edit-form>
    </lightning-modal-body>

    <lightning-modal-footer>
        <div class="footer-container">
            <c-error-popover
                title="Validation Error"
                message-body={errorMessage}
                errors={errorList}
                visible={showError}
                onclose={handlePopoverClose}>
            </c-error-popover>

            <lightning-button
                label="Cancel"
                onclick={handleCancel}>
            </lightning-button>

            <lightning-button
                label="Save"
                variant="brand"
                onclick={handleSaveClick}>
            </lightning-button>
        </div>
    </lightning-modal-footer>
</template>
```

### `accountRecordModal.js`

This is the example supplied for the modal, including its current `reportValidity()` call. See **Validation caveat** below for the recommended supported adjustment.

```javascript
import { api } from 'lwc';
import LightningModal from 'lightning/modal';

export default class AccountRecordModal extends LightningModal {
    @api recordId;

    showError = false;
    errorMessage = '';
    errorList = [];

    get modalTitle() {
        return this.recordId
            ? 'Edit Account'
            : 'Create Account';
    }

    handleSaveClick() {
        this.showError = false;
        this.errorList = [];

        const requiredFields = this.template.querySelectorAll(
            'lightning-input-field[data-required="true"]'
        );

        const errors = [];

        requiredFields.forEach(field => {
            // Display field-level validation errors (see caveat below).
            field.reportValidity();

            const value = field.value;
            const isEmpty =
                value === null ||
                value === undefined ||
                (typeof value === 'string' && value.trim() === '') ||
                (Array.isArray(value) && value.length === 0);

            if (isEmpty) {
                errors.push(`${field.dataset.label} is required.`);
            }
        });

        if (errors.length > 0) {
            this.errorMessage = 'Please complete the required fields.';
            this.errorList = errors;
            this.showError = true;
            return;
        }

        const submitButton = this.template.querySelector(
            '[data-id="submitButton"]'
        );

        if (submitButton) {
            submitButton.click();
        }
    }

    // Handle Salesforce server-side errors.
    handleError(event) {
        const detail = event.detail || {};
        const output = detail.output || {};
        const errors = [];

        // Record-level errors.
        (output.errors || []).forEach(error => {
            if (error.message) {
                errors.push(error.message);
            }
        });

        // Field-level errors.
        const fieldErrors = output.fieldErrors || {};
        Object.keys(fieldErrors).forEach(fieldName => {
            fieldErrors[fieldName].forEach(error => {
                if (error.message) {
                    errors.push(error.message);
                }
            });
        });

        this.errorMessage =
            detail.message || 'Unable to save record.';
        this.errorList = [...new Set(errors)];
        this.showError = true;
    }

    handleChange() {
        this.showError = false;
        this.errorList = [];
    }

    handlePopoverClose() {
        this.showError = false;
    }

    handleSuccess(event) {
        this.showError = false;
        this.errorList = [];
        this.close({
            success: true,
            recordId: event.detail.id
        });
    }

    handleCancel() {
        this.close();
    }
}
```

### `accountRecordModal.css`

**Keep this CSS on the modal rather than changing the reusable popover's CSS.** `justify-content: flex-end` aligns the footer controls to the right; `text-align: left` controls inherited text alignment inside the popover.

```css
.footer-container {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;
    width: 100%;
    text-align: left;
}
```

### `accountRecordModal.js-meta.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<LightningComponentBundle xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>62.0</apiVersion>
    <isExposed>false</isExposed>
</LightningComponentBundle>
```

## 2. Optional example launcher

Add a parent LWC to a Lightning page to open the modal using a button and optionally edit the Account on a record page.

### `accountFormDemo.html`

```html
<template>
    <lightning-card title="Account Form Demo">
        <div class="slds-p-around_medium">
            <lightning-button
                label="Create Account"
                variant="brand"
                onclick={handleCreate}>
            </lightning-button>
            <template if:true={recordId}>
                <lightning-button
                    label="Edit Account"
                    class="slds-m-left_small"
                    onclick={handleEdit}>
                </lightning-button>
            </template>
        </div>
    </lightning-card>
</template>
```

### `accountFormDemo.js`

```javascript
import { LightningElement, api } from 'lwc';
import AccountRecordModal from 'c/accountRecordModal';

export default class AccountFormDemo extends LightningElement {
    @api recordId;

    async handleCreate() {
        return AccountRecordModal.open({
            size: 'medium',
            description: 'Create Account',
            recordId: null
        });
    }

    async handleEdit() {
        return AccountRecordModal.open({
            size: 'medium',
            description: 'Edit Account',
            recordId: this.recordId
        });
    }
}
```

### `accountFormDemo.js-meta.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<LightningComponentBundle xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>62.0</apiVersion>
    <isExposed>true</isExposed>
    <targets>
        <target>lightning__AppPage</target>
        <target>lightning__HomePage</target>
        <target>lightning__RecordPage</target>
    </targets>
</LightningComponentBundle>
```

## 3. How it works

1. Click **Create Account** (or **Edit Account** when an existing Account ID is available).
2. The record edit form displays **Name**, **Phone**, **Website**, and **Industry**.
3. Click **Save**. The handler checks the two demo-required fields and populates `c-error-popover` if either is empty.
4. If custom required-field checks pass, the hidden submit button initiates the normal form submission and native Salesforce validation.
5. Salesforce errors are collected by `handleError` and displayed in the popover.
6. On successful save, `handleSuccess` closes the modal with `{ success: true, recordId }`.

### Validation caveat: `lightning-input-field.reportValidity()`

The JavaScript above reproduces the supplied example, but Salesforce documents **`reportValidity()` on `lightning-input-field` as reserved for internal use**. It is **not a supported public API** for coloring input fields red on demand.

**Recommended supported approach:** Remove `field.reportValidity();` from `handleSaveClick()` and let native form submission perform client-side validation. If you want both the custom popover **and** the native required-field errors to appear after a Save click, call the hidden submit button even when the custom error list is nonempty. Do not return early in that case. Native form validation prevents invalid fields from being submitted. Keep the custom popover logic to summarize missing values.

For a component where programmatic `reportValidity()` is specifically required, consider using `lightning-input` and handling the value mapping rather than `lightning-input-field`.

## 4. Quick test checklist

- [ ] Create modal opens when **Create Account** is clicked.
- [ ] Edit modal opens with the existing Account data when `recordId` is passed.
- [ ] Error icon appears immediately to the left of **Cancel**, followed by **Save**.
- [ ] Popover title, message, and list are left-aligned.
- [ ] Missing Name or Phone displays a custom error summary.
- [ ] Native required-field validation highlights invalid inputs when the form's submit button is activated.
- [ ] A server-side validation error appears in the popover.
- [ ] A successful save closes the modal and returns the record ID.

## References

- [Salesforce Lightning Modal](https://developer.salesforce.com/docs/platform/lightning-component-reference/guide/lightning-modal.html)
- [Salesforce Modal Footer](https://developer.salesforce.com/docs/platform/lightning-component-reference/guide/lightning-modal-footer.html)
- [Salesforce Record Edit Form](https://developer.salesforce.com/docs/platform/lightning-component-reference/guide/lightning-record-edit-form.html)
- [Salesforce Input Field](https://developer.salesforce.com/docs/platform/lightning-component-reference/guide/lightning-input-field.html)
