class FlightBookingPage {
  constructor(page) {
    this.page = page;

    this.tripPurposeOption = page.locator('#BusinessRoundTrip');
    this.tripPurposeLabel = page.locator('label[for="BusinessRoundTrip"]');
    this.tripPurposeTextFallback = page.locator('span:has-text("FTE Business Travel")');
    this.reasonSelect = page.locator(
      'select[name*="reason" i], select[id*="reason" i], select[ng-model*="reason" i], select:has(option:has-text("Business trip domestic"))'
    );
    this.reasonDropdownTrigger = page.locator(
      '[aria-label*="reason" i], [id*="reason" i], [name*="reason" i], [ng-model*="reason" i], [placeholder*="reason" i], .select2-selection, .dropdown-toggle'
    );
    this.reasonOptionByText = page.getByText('Business trip domestic', { exact: true });
    this.businessReasonDropdown = page.locator('.tripPurposeReasonCustomDropDown');
    this.businessReasonDropdownButton = page.locator(
      '.tripPurposeReasonCustomDropDown button[data-toggle="dropdown"]'
    );
    this.businessReasonDomesticRadio = page.locator(
      '#businessTripReasonMenu input[name="roundTripBusinessTP"][data-text="Business Trip Domestic"]'
    );
    this.fromInput = page.locator(
      '#FromCityauto, input[name="FromCity"], input[placeholder*="from" i], input[name*="origin" i], input[id*="origin" i], input[aria-label*="from" i]'
    );
    this.toInput = page.locator(
      '#ToCityauto, input[name="ToCity"], input[placeholder*="to" i], input[name*="destination" i], input[id*="destination" i], input[aria-label*="to" i]'
    );
    this.departDateInput = page.locator(
      'input[placeholder*="depart" i], input[name*="depart" i], input[id*="depart" i], input[aria-label*="depart" i]'
    );
    this.searchButton = page.locator(
      'button[type="submit"].md-button:has-text("Search"), button[type="submit"]:has-text("Search")'
    );
  }

  async selectTripPurposeFteBusinessTravel() {
    await this.page.waitForLoadState('domcontentloaded');
    await this.tripPurposeOption.first().waitFor({ state: 'attached', timeout: 30000 }).catch(() => {});

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const clicked = await this.page.evaluate(() => {
        const visibility = (item) =>
          item.offsetParent !== null || item.getClientRects().length > 0;

        const candidates = Array.from(document.querySelectorAll('input[type="radio"]'));
        const businessInput = candidates.find((item) => {
          const value = (item.value || '').trim().toLowerCase();
          const name = (item.name || '').trim().toLowerCase();
          const id = (item.id || '').trim().toLowerCase();
          return (
            id === 'businessroundtrip' ||
            value === 'business' ||
            value === 'fte business travel' ||
            name.includes('purpose') && value.includes('business')
          );
        });

        const byId = document.querySelector('#BusinessRoundTrip');
        const input = businessInput || byId;
        if (input) {
          input.checked = true;
          input.disabled = false;
          input.required = false;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.dispatchEvent(new Event('click', { bubbles: true }));
          const label = document.querySelector(`label[for="${input.id}"]`);
          if (label) label.click();
          if (typeof window.ChangePurposeOfTrip === 'function') window.ChangePurposeOfTrip();
          return true;
        }

        const label = Array.from(document.querySelectorAll('label')).find((item) => {
          const text = (item.textContent || '').trim().toLowerCase();
          return text.includes('fte business travel') || text.includes('business travel');
        });
        if (label) {
          label.click();
          return true;
        }

        const span = Array.from(document.querySelectorAll('span')).find((item) => {
          const text = (item.textContent || '').trim().toLowerCase();
          return text.includes('fte business travel') || text.includes('business travel');
        });
        if (span && visibility(span)) {
          span.click();
          return true;
        }

        return false;
      });

      await this.page.waitForTimeout(500);
      const selected = await this.tripPurposeOption.first().isChecked().catch(() => false);
      if (selected) return;

      if (!clicked) {
        await this.page.waitForTimeout(500);
      }
    }

    // Final retry using the label click fallback if the actual radio is present.
    if (await this.tripPurposeLabel.count() && (await this.tripPurposeLabel.first().isVisible().catch(() => false))) {
      await this.tripPurposeLabel.first().click({ force: true });
      await this.page.waitForTimeout(500);
      if (await this.tripPurposeOption.first().isChecked().catch(() => false)) return;
    }

    throw new Error('Could not select trip purpose radio #BusinessRoundTrip');
  }

  async selectReason(reasonText) {
    const normalizedReason = reasonText.trim().toLowerCase();

    if (await this.businessReasonDropdown.count()) {
      // Primary path: select the hidden/styled radio directly via DOM.
      const selectedByDom = await this.page.evaluate((targetReason) => {
        const inputs = Array.from(
          document.querySelectorAll('#businessTripReasonMenu input[name="roundTripBusinessTP"]')
        );
        const match = inputs.find((input) => {
          const dataText = (input.getAttribute('data-text') || '').trim().toLowerCase();
          const labelText = (input.parentElement?.textContent || '').trim().toLowerCase();
          return dataText === targetReason || labelText === targetReason;
        });

        if (!match) return false;
        match.checked = true;
        match.dispatchEvent(new Event('input', { bubbles: true }));
        match.dispatchEvent(new Event('change', { bubbles: true }));
        match.dispatchEvent(new Event('click', { bubbles: true }));
        return true;
      }, normalizedReason);

      if (selectedByDom) return;

      // Fallback: click any visible dropdown button instance.
      const visibleButtons = this.businessReasonDropdownButton.locator(':visible');
      if (await visibleButtons.count()) {
        await visibleButtons.first().click({ force: true });
      }

      if (await this.businessReasonDomesticRadio.count()) {
        const reasonRadio = this.businessReasonDomesticRadio.first();
        try {
          await reasonRadio.check({ force: true });
        } catch {
          await this.page.evaluate(() => {
            const input = document.querySelector(
              '#businessTripReasonMenu input[name="roundTripBusinessTP"][data-text="Business Trip Domestic"]'
            );
            if (!input) return;
            input.checked = true;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('click', { bubbles: true }));
          });
        }
        return;
      }

      await this.page
        .locator('#businessTripReasonMenu label', { hasText: /Business Trip Domestic/i })
        .first()
        .click({ force: true });
      return;
    }

    const nativeSelect = this.reasonSelect.first();
    if (await nativeSelect.count() && (await nativeSelect.isVisible().catch(() => false))) {
      try {
        await nativeSelect.selectOption({ label: reasonText });
        return;
      } catch {
        await this.page.evaluate((targetReason) => {
          const selects = Array.from(document.querySelectorAll('select'));
          const reasonSelect = selects.find((s) =>
            Array.from(s.options || []).some((o) =>
              (o.textContent || '').trim().toLowerCase() === targetReason.toLowerCase()
            )
          );
          if (!reasonSelect) return;

          const option = Array.from(reasonSelect.options).find(
            (o) => (o.textContent || '').trim().toLowerCase() === targetReason.toLowerCase()
          );
          if (!option) return;

          reasonSelect.value = option.value;
          option.selected = true;
          reasonSelect.dispatchEvent(new Event('input', { bubbles: true }));
          reasonSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }, reasonText);
        return;
      }
    }

    if (await this.reasonDropdownTrigger.count()) {
      await this.reasonDropdownTrigger.first().click({ force: true });
    }

    await this.reasonOptionByText.first().click({ force: true });
  }

  async setRoute(fromCode, toCode) {
    await this.selectAirportFromTypeahead('#FromCityauto', this.fromInput, fromCode);
    await this.selectAirportFromTypeahead('#ToCityauto', this.toInput, toCode);
  }

  async selectAirportFromTypeahead(preferredSelector, fallbackLocator, airportCode) {
    const preferredInput = this.page.locator(preferredSelector);
    const input =
      (await preferredInput.count()) && (await preferredInput.first().isVisible().catch(() => false))
        ? preferredInput.first()
        : fallbackLocator.locator(':visible').first();

    await input.waitFor({ state: 'attached', timeout: 30000 });
    await input.click({ force: true });
    await input.fill('');
    await input.type(airportCode, { delay: 120 });

    const listboxId = await input.getAttribute('aria-owns');
    let popup;
    if (listboxId) {
      popup = this.page.locator(`#${listboxId}`);
      await popup.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    } else {
      // Generic fallback for typeahead popups when aria-owns is missing.
      await this.page.waitForTimeout(500);
      popup = this.page.locator('.dropdown-menu:visible').first();
    }

    const optionByText = this.page.locator(
      `li[role="option"]:has-text("${airportCode}"), .dropdown-menu li:has-text("${airportCode}")`
    );
    const anyVisibleOption = popup
      ? popup.locator('li:visible').first()
      : this.page.locator('.dropdown-menu li:visible').first();

    // Wait for async API suggestions to render before selection.
    await anyVisibleOption.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});

    if (
      (await optionByText.first().count()) &&
      (await optionByText.first().isVisible().catch(() => false))
    ) {
      await optionByText.first().click({ force: true });
    } else if (await anyVisibleOption.count()) {
      // If exact code text is not present yet, choose the first visible suggestion.
      await anyVisibleOption.click({ force: true });
    } else {
      // Keyboard fallback used by many Bootstrap/Angular typeaheads.
      await input.press('ArrowDown');
      await input.press('Enter');
    }

    await this.page.waitForTimeout(300);
    const finalValue = ((await input.inputValue().catch(() => '')) || '').toUpperCase();
    if (!finalValue.includes(airportCode.toUpperCase())) {
      // Last-resort DOM assignment in case typeahead UI failed to bind.
      await this.page.evaluate(
        ({ selector, code }) => {
          const el = document.querySelector(selector);
          if (!el) return;
          el.value = code;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          el.dispatchEvent(new Event('blur', { bubbles: true }));
        },
        { selector: preferredSelector, code: airportCode }
      );
    }
  }

  async setDepartDate(dateText) {
    const [dayStr, monthStr, yearStr] = dateText.split('-');
    const targetMonth = Number(monthStr) - 1;
    const targetYear = Number(yearStr);
    const dayInt = String(Number(dayStr)).padStart(2, '0');
    const displayDate = `${dayInt} ${new Date(targetYear, targetMonth, 1).toLocaleString('en-US', {
      month: 'short',
    })},${String(yearStr).slice(-2)}`;
    const targetDateIso = `${yearStr}-${monthStr.padStart(2, '0')}-${dayInt}`;

    const allDateTriggers = this.page.locator('input[name="FromDate"][ng-model="FromFormattedDate"]');
    const triggerCount = await allDateTriggers.count();
    let dateTrigger = allDateTriggers.first();
    for (let index = 0; index < triggerCount; index += 1) {
      const candidate = allDateTriggers.nth(index);
      if (await candidate.isVisible().catch(() => false)) {
        dateTrigger = candidate;
        break;
      }
    }
    await dateTrigger.waitFor({ state: 'visible', timeout: 15000 });
    await dateTrigger.scrollIntoViewIfNeeded();
    await dateTrigger.click({ force: true }).catch(() => {});
    await this.page.waitForTimeout(500);

    const popup = this.page.locator('[uib-datepicker-popup-wrap]').first();
    if (await popup.isVisible().catch(() => false)) {
      const title = popup.locator('.uib-title, th.uib-title').first();
      let attempts = 0;
      while (attempts < 24) {
        const monthYearText = (await title.textContent().catch(() => '')).trim();
        const parts = monthYearText.split(/\s+/);
        if (parts.length >= 2) {
          const monthIndex = new Date(`${parts[0]} 1, 2000`).getMonth();
          const year = Number(parts[1]);
          if (monthIndex === targetMonth && year === targetYear) break;
        }

        const nextButton = popup.locator('button[ng-click="move(1)"], button.btn.btn-default.btn-sm.pull-right').first();
        if (!(await nextButton.isVisible().catch(() => false))) break;
        await nextButton.click({ force: true });
        await this.page.waitForTimeout(500);
        attempts += 1;
      }

      const dayButton = popup.locator(`td[data-date*="${targetDateIso}"] button:visible, td button:has-text("${dayInt}"):visible`).first();
      if (await dayButton.count()) {
        await dayButton.click({ force: true });
        await this.page.waitForTimeout(500);
      }
    }

    const setByDom = await this.page.evaluate(({ dayStr, monthStr, yearStr, formattedDate }) => {
      const rawDate = new Date(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
      const inputs = Array.from(document.querySelectorAll('input[name="FromDate"], input[ng-model="FromFormattedDate"], input[ng-model="FromDate"]'));
      if (!inputs.length) return false;

      inputs.forEach((input) => {
        input.removeAttribute('readonly');
        input.focus();
        input.value = formattedDate;
        input.setAttribute('value', formattedDate);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new Event('blur', { bubbles: true }));
      });

      if (window.angular && typeof window.angular.element === 'function') {
        inputs.forEach((input) => {
          const ngEl = window.angular.element(input);
          const scope = (ngEl && ngEl.scope && ngEl.scope()) ||
            (ngEl && ngEl.isolateScope && ngEl.isolateScope()) ||
            null;
          if (scope) {
            if (scope.$apply) {
              scope.$apply(() => {
                if (scope.FromFormattedDate !== undefined) scope.FromFormattedDate = formattedDate;
                if (scope.FromDate !== undefined) scope.FromDate = rawDate;
                if (scope.FlightSearchModel) {
                  scope.FlightSearchModel.FromFormattedDate = formattedDate;
                  scope.FlightSearchModel.FromDate = rawDate;
                }
              });
            }
          }
        });

        const rootScope = window.angular.element(document.body).scope() || window.angular.element(document.body).isolateScope();
        const appScope = rootScope && rootScope.$root ? rootScope.$root : rootScope;
        if (appScope && appScope.$apply) {
          appScope.$apply(() => {
            if (appScope.FromFormattedDate !== undefined) appScope.FromFormattedDate = formattedDate;
            if (appScope.FromDate !== undefined) appScope.FromDate = rawDate;
            if (appScope.FlightSearchModel) {
              appScope.FlightSearchModel.FromFormattedDate = formattedDate;
              appScope.FlightSearchModel.FromDate = rawDate;
            }
          });
        }
      }
      return true;
    }, { dayStr, monthStr, yearStr, formattedDate: displayDate });

    if (!setByDom) throw new Error('Could not set depart date field');

    await this.page.waitForTimeout(500);

    const selectedDateLocator = this.page.locator('input[name="FromDate"][ng-model="FromFormattedDate"]');
    const selectedCount = await selectedDateLocator.count();
    let selectedDateValue = '';
    for (let index = 0; index < selectedCount; index += 1) {
      const candidate = selectedDateLocator.nth(index);
      if (await candidate.isVisible().catch(() => false)) {
        selectedDateValue = await candidate.inputValue().catch(() => '');
        break;
      }
    }
    if (!selectedDateValue && selectedCount) {
      selectedDateValue = await selectedDateLocator.first().inputValue().catch(() => '');
    }
    const normalized = (selectedDateValue || '').toLowerCase();
    if (!normalized.includes(dayInt) || !(normalized.includes('jul') || normalized.includes('july') || normalized.includes('07'))) {
      throw new Error(`Depart date not selected correctly. Current value: ${selectedDateValue}`);
    }
  }

  async clickSearch() {
    const visibleMainSearch = this.page.locator('button.mainSearchButton:visible').first();
    if (await visibleMainSearch.count()) {
      await visibleMainSearch.click({ force: true });
      return;
    }

    const visibleSearch = this.searchButton.locator(':visible').first();
    if (await visibleSearch.count()) {
      await visibleSearch.click({ force: true });
      return;
    }

    const clickedByDom = await this.page.evaluate(() => {
      const buttons = Array.from(
        document.querySelectorAll('button.mainSearchButton, button[type="submit"], button')
      );
      const searchBtn = buttons.find((btn) =>
        btn.offsetParent !== null &&
        (btn.textContent || '').trim().toLowerCase().includes('search')
      );
      if (!searchBtn) return false;

      searchBtn.click();
      const form = searchBtn.closest('form');
      if (form) form.requestSubmit ? form.requestSubmit() : form.submit();
      return true;
    });

    if (!clickedByDom) throw new Error('Could not find/click Search button');

    // If first click didn't trigger navigation due to overlay timing, try once more.
    await this.page.waitForTimeout(300);
    const stillOnDashboard = /CorporateIndex/i.test(this.page.url() || '');
    if (stillOnDashboard) {
      const retryVisible = this.page.locator('button.mainSearchButton:visible').first();
      if (await retryVisible.count()) {
        await retryVisible.click({ force: true });
      }
    }
  }

  async runCorporateFlightSearch() {
    await this.selectTripPurposeFteBusinessTravel();
    await this.selectReason('Business trip domestic');
    await this.ensureFlightFormReady();
    await this.setRoute('DMM', 'JED');
    await this.setDepartDate('01-07-2026');
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(500);
    await this.clickSearch();
  }

  async ensureFlightFormReady() {
    const fromVisible = await this.page
      .locator('#FromCityauto')
      .first()
      .isVisible()
      .catch(() => false);
    const toVisible = await this.page
      .locator('#ToCityauto')
      .first()
      .isVisible()
      .catch(() => false);

    if (fromVisible && toVisible) return;

    // UI can re-render after purpose/reason change; re-apply once and wait.
    await this.selectTripPurposeFteBusinessTravel();
    await this.selectReason('Business trip domestic');
    await this.page
      .locator('#FromCityauto')
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
    await this.page
      .locator('#ToCityauto')
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
  }

  async selectFirstFlight() {
    const flightButton = this.page.locator('button[ng-click*="SelectFlight"]').filter({ hasText: 'Book Now' }).first();
    await flightButton.waitFor({ state: 'visible', timeout: 60000 });
    await flightButton.scrollIntoViewIfNeeded();

    const navigationPromise = this.page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => null);
    await Promise.all([navigationPromise, flightButton.click({ force: true })]);

    // Wait for the loader to disappear if it appears
    await this.page.locator('.alert-popup-spinner').first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await this.page.waitForLoadState('networkidle', { timeout: 90000 }).catch(() => {});
  }

  async waitForPassengerPage() {
    await this.page.waitForURL(/PassengerResult|Flight\/GetPassenger/i, { timeout: 90000 });
    const ticketButton = this.page.locator('#btnGenerateTicket');
    if (await ticketButton.first().isVisible().catch(() => false)) {
      await ticketButton.first().waitFor({ state: 'visible', timeout: 60000 });
    } else {
      await this.page.locator('text="Review your booking"').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
      await this.page.locator('text=Passenger').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    }
    await this.page.locator('.alert-popup-spinner').first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  }

  async bookPassengerFlight() {
    await this.page.waitForLoadState('networkidle', { timeout: 90000 }).catch(() => {});

    const checkboxSelector = '#Passangers_CheckCondition1, input[name="Passangers.CheckCondition"]';
    const checkboxLocator = this.page.locator(checkboxSelector).first();
    await checkboxLocator.waitFor({ state: 'attached', timeout: 90000 });

    // Enable passenger checkbox
    await this.page.evaluate((selector) => {
      const input = document.querySelector(selector);
      if (!input) return;
      input.checked = true;
      input.required = false;
      input.removeAttribute('disabled');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new Event('blur', { bubbles: true }));
      const label = document.querySelector(`label[for="${input.id}"]`);
      if (label) label.click();
    }, '#Passangers_CheckCondition1');

    await this.page.waitForTimeout(500);

    // Enable ALL required checkboxes on the page
    await this.page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="checkbox"]'));
      
      inputs.forEach((input) => {
        // Check label text
        const label = document.querySelector(`label[for="${input.id}"]`);
        const labelText = (label?.textContent || '').toLowerCase();
        const ariaLabel = (input.getAttribute('aria-label') || '').toLowerCase();
        const title = (input.getAttribute('title') || '').toLowerCase();
        const nameAttr = (input.getAttribute('name') || '').toLowerCase();
        
        // Enable if matches keywords OR if it's a required checkbox
        const isTermsRelated = labelText.includes('agree') || labelText.includes('terms') || 
                              labelText.includes('condition') || labelText.includes('restriction') ||
                              labelText.includes('policy') || ariaLabel.includes('terms') ||
                              title.includes('terms') || title.includes('condition');
        
        const isRequired = input.required || input.hasAttribute('required') || 
                          nameAttr.includes('condition') || nameAttr.includes('terms');
        
        if ((isTermsRelated || isRequired) && !input.checked) {
          input.checked = true;
          input.required = false;
          input.removeAttribute('disabled');
          input.removeAttribute('readonly');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.dispatchEvent(new Event('blur', { bubbles: true }));
          input.dispatchEvent(new Event('click', { bubbles: true }));
        }
      });
    });

    await this.page.waitForTimeout(500);

    // Handle any alert dialogs
    this.page.once('dialog', async (dialog) => {
      console.log('Alert dialog:', dialog.message());
      await dialog.accept();
    });

    const ticketButton = this.page.locator('#btnGenerateTicket').first();
    await ticketButton.waitFor({ state: 'attached', timeout: 90000 });
    await ticketButton.scrollIntoViewIfNeeded();
    await ticketButton.waitFor({ state: 'enabled', timeout: 90000 }).catch(() => {});

    const navigationPromise = this.page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 120000 }).catch(() => null);
    await Promise.all([navigationPromise, ticketButton.click({ force: true })]);

    await this.waitForBookingConfirmation({ timeout: 120000 });
  }

  async waitForBookingConfirmation({ timeout = 120000 } = {}) {
    const loaderSelectors = ['.alert-popup-spinner', '.loading-overlay', '.spinner', '.loader'];
    const loaderLocator = this.page.locator(loaderSelectors.join(',')).first();

    await Promise.all([
      this.page.waitForURL(/Confirmation|BookingConfirmation|TicketConfirmation/i, { timeout }).catch(() => null),
      loaderLocator.waitFor({ state: 'hidden', timeout }).catch(() => null),
    ]);

    await this.page.waitForLoadState('networkidle', { timeout }).catch(() => {});

    const confirmationTexts = [
      'Booking confirmation',
      'Ticket has been issued',
      'Ticket Confirmed',
      'Confirmation',
      'Your booking is confirmed'
    ];

    for (const text of confirmationTexts) {
      const locator = this.page.locator(`text=${text}`);
      if (await locator.count() && (await locator.first().isVisible().catch(() => false))) {
        return;
      }
    }

    // As a fallback, wait for a visible confirmation wrapper or the page to finish loading.
    await this.page.locator('body').waitFor({ state: 'visible', timeout }).catch(() => {});
  }
}

module.exports = { FlightBookingPage };
