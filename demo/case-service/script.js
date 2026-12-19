(function ($) {
  'use strict';

  $(function () {
    var $header = $('#site-header');
    var $navToggle = $('[data-nav-toggle]');
    var $form = $('#request-form');
    var $success = $('#request-success');
    var $service = $('#request-service');
    var $name = $('#request-name');
    var $phone = $('#request-phone');
    var $telegram = $('#request-telegram');
    var $email = $('#request-email');
    var $consent = $('#request-consent');
    var $contactFields = $phone.add($telegram).add($email);
    var highlightTimer = null;
    var submitTimer = null;
    var savedScrollY = 0;
    var $submit = $form.find('button[type="submit"]');
    var submitLabel = $submit.html();

    function setMenu(open) {
      if ($header.hasClass('is-open') === open) {
        return;
      }

      if (open) {
        savedScrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
      }

      $header.toggleClass('is-open', open);
      $navToggle.attr('aria-expanded', open ? 'true' : 'false');
      $('body')
        .toggleClass('menu-open', open)
        .css('top', open ? -savedScrollY + 'px' : '');

      if (!open) {
        if ('scrollBehavior' in document.documentElement.style) {
          window.scrollTo({ top: savedScrollY, left: 0, behavior: 'instant' });
        } else {
          window.scrollTo(0, savedScrollY);
        }
      }
    }

    $navToggle.on('click', function () {
      setMenu(!$header.hasClass('is-open'));
    });

    $header.on('click', '[data-nav] a', function () {
      setMenu(false);
    });

    $(document).on('keydown', function (event) {
      if (event.key === 'Escape' || event.key === 'Esc' || event.which === 27) {
        setMenu(false);
      }
    });

    $(window).on('resize', function () {
      if ($(window).width() > 920) {
        setMenu(false);
      }
    });

    $('[data-toggle="rows"]').each(function () {
      var $button = $(this);

      $button.on('click', function () {
        var container = document.getElementById($button.attr('aria-controls'));
        if (!container) {
          return;
        }

        var $rows = $(container).find('[data-row-index]');
        var expanded = $button.attr('aria-expanded') === 'true';

        if (!expanded) {
          $rows.removeClass('is-hidden');
          $button
            .attr('aria-expanded', 'true')
            .text($button.attr('data-label-less') || 'Свернуть');
        } else {
          var visibleCount = parseInt($(container).attr('data-visible-count'), 10) || 0;
          $rows.filter(function () {
            return parseInt($(this).attr('data-row-index'), 10) >= visibleCount;
          }).addClass('is-hidden');
          $button
            .attr('aria-expanded', 'false')
            .text($button.attr('data-label-more') || 'Показать ещё');
        }
      });
    });

    function errorFor(key) {
      return $form.find('[data-error-for="' + key + '"]');
    }

    function hideError(key) {
      errorFor(key).prop('hidden', true);
      if (key === 'contact') {
        $contactFields.removeAttr('aria-invalid');
      } else if (key === 'name') {
        $name.removeAttr('aria-invalid');
      } else if (key === 'service') {
        $service.removeAttr('aria-invalid');
      } else if (key === 'consent') {
        $consent.removeAttr('aria-invalid');
      }
    }

    function clearValidation() {
      $form.find('.field-error').prop('hidden', true);
      $form.find('[aria-invalid]').removeAttr('aria-invalid');
    }

    function getInvalidContactFields() {
      var phone = String($phone.val() || '').trim();
      var telegram = String($telegram.val() || '').trim();
      var email = String($email.val() || '').trim();

      if (!phone && !telegram && !email) {
        return $contactFields;
      }

      var $invalid = $();

      if (phone && phone.replace(/\D/g, '').length < 6) {
        $invalid = $invalid.add($phone);
      }
      if (telegram && !/^@?[\w.]{3,}$/.test(telegram)) {
        $invalid = $invalid.add($telegram);
      }
      if (email && !/^\S+@\S+\.\S+$/.test(email)) {
        $invalid = $invalid.add($email);
      }

      return $invalid;
    }

    function applyContactState(show) {
      var $invalid = getInvalidContactFields();

      $contactFields.removeAttr('aria-invalid');
      if (show) {
        $invalid.attr('aria-invalid', 'true');
      }
      errorFor('contact').prop('hidden', !show);

      return $invalid;
    }

    $name.on('input change', function () {
      if (String($name.val() || '').trim().length >= 2) {
        hideError('name');
      } else if (!errorFor('name').prop('hidden')) {
        $name.attr('aria-invalid', 'true');
      }
    });

    $contactFields.on('input change', function () {
      if (errorFor('contact').prop('hidden')) {
        return;
      }

      if (applyContactState(true).length === 0) {
        hideError('contact');
      }
    });

    $service.on('change', function () {
      if (String($service.val() || '') !== '') {
        hideError('service');
      }
    });

    $consent.on('change', function () {
      if ($consent.is(':checked')) {
        hideError('consent');
      }
    });

    $form.on('submit', function (event) {
      event.preventDefault();

      clearValidation();

      var $firstInvalid = $();

      if (String($name.val() || '').trim().length < 2) {
        $name.attr('aria-invalid', 'true');
        errorFor('name').prop('hidden', false);
        $firstInvalid = $firstInvalid.add($name);
      }

      var $invalidContacts = applyContactState(true);
      if ($invalidContacts.length > 0) {
        $firstInvalid = $firstInvalid.add($invalidContacts);
      } else {
        hideError('contact');
      }

      if (String($service.val() || '') === '') {
        $service.attr('aria-invalid', 'true');
        errorFor('service').prop('hidden', false);
        $firstInvalid = $firstInvalid.add($service);
      }

      if (!$consent.is(':checked')) {
        $consent.attr('aria-invalid', 'true');
        errorFor('consent').prop('hidden', false);
        $firstInvalid = $firstInvalid.add($consent);
      }

      if ($firstInvalid.length > 0) {
        $firstInvalid[0].focus();
        return;
      }

      if ($form.hasClass('is-submitting')) {
        return;
      }

      $form.addClass('is-submitting').attr('aria-busy', 'true');
      $submit.prop('disabled', true).text('Отправляем…');

      window.clearTimeout(submitTimer);
      submitTimer = window.setTimeout(function () {
        $form.removeClass('is-submitting').removeAttr('aria-busy');
        $submit.prop('disabled', false).html(submitLabel);
        $form.prop('hidden', true);
        $success.prop('hidden', false);
        if ($success.length && typeof $success[0].scrollIntoView === 'function') {
          $success[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 800);
    });

    $(document).on('click', '[data-order]', function () {
      var value = String($(this).attr('data-order') || '');
      if (!value) {
        return;
      }

      var exists = $service.find('option').filter(function () {
        return $(this).text().trim() === value;
      }).length > 0;

      if (!exists) {
        $service.append($('<option>').text(value));
      }

      $service.val(value);
      hideError('service');

      var requestSection = document.getElementById('request');
      if (requestSection && typeof requestSection.scrollIntoView === 'function') {
        requestSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      window.clearTimeout(highlightTimer);
      $service.removeClass('is-highlighted');
      // Перезапуск подсветки при повторном клике по той же услуге.
      void $service[0].offsetWidth;
      $service.addClass('is-highlighted');
      highlightTimer = window.setTimeout(function () {
        $service.removeClass('is-highlighted');
      }, 1600);
    });

    var $lightbox = $('#lightbox');
    var lightboxEl = $lightbox[0];

    function closeLightbox() {
      if (!lightboxEl) {
        return;
      }

      if (typeof lightboxEl.close === 'function') {
        lightboxEl.close();
      } else {
        $lightbox.removeAttr('open');
        $('body').removeClass('lightbox-open');
      }
    }

    if (lightboxEl) {
      $('.admin-card__open').on('click', function () {
        var $trigger = $(this);
        var $card = $trigger.closest('.admin-card');
        var $image = $card.find('img').first();
        var title = $.trim($card.find('.admin-card__title').text());
        var text = $.trim($card.find('.admin-card__text').text());

        var lightboxImage = $('#lightbox-image').attr({
          src: $image.attr('src') || '',
          alt: $image.attr('alt') || ''
        }).get(0);
        var syncLightboxShape = function () {
          lightboxEl.classList.toggle('lightbox--tall', lightboxImage.naturalHeight > lightboxImage.naturalWidth);
        };
        if (lightboxImage.complete) {
          syncLightboxShape();
        } else {
          lightboxImage.onload = syncLightboxShape;
        }
        $('#lightbox-title').text(title);
        $('#lightbox-caption').text(text + ' Типовой интерфейс из официальных материалов 1С-Битрикс; не из проектов Ксении.');
        $('body').addClass('lightbox-open');

        if (typeof lightboxEl.showModal === 'function') {
          lightboxEl.showModal();
        } else {
          $lightbox.attr('open', 'open');
        }
      });

      $lightbox.on('click', '[data-lightbox-close]', function () {
        closeLightbox();
      });

      $lightbox.on('click', function (event) {
        if (event.target === lightboxEl) {
          closeLightbox();
        }
      });

      lightboxEl.addEventListener('close', function () {
        document.body.classList.remove('lightbox-open');
      });
    }
  });
}(jQuery));
