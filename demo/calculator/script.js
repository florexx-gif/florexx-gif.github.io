(function ($) {
  'use strict';

  // jQuery выбран осознанно: он часто уже подключён в шаблонах 1С-Битрикс,
  // поэтому калькулятор можно встроить в существующий проект без новых зависимостей.
  // Расчёты, форматирование и работа с data-атрибутами — на нативном JavaScript.
  var $form = $('#estimate-form');
  if (!$form.length) {
    return;
  }

  var money = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0
  });

  function formatMoney(value) {
    return money.format(value);
  }

  function formatDays(value) {
    var lastTwo = value % 100;
    var last = value % 10;

    if (lastTwo >= 11 && lastTwo <= 14) {
      return value + ' рабочих дней';
    }

    if (last === 1) {
      return value + ' рабочий день';
    }

    if (last >= 2 && last <= 4) {
      return value + ' рабочих дня';
    }

    return value + ' рабочих дней';
  }

  function updateEstimate() {
    var $service = $form.find('input[name="service"]:checked');
    if (!$service.length) {
      return;
    }

    var quantity = parseInt($('#quantity').val(), 10) || 1;
    var baseTitle = $service.data('title');
    var basePrice = Number($service.data('price'));
    var baseDays = Number($service.data('days'));
    var items = [];
    var total = basePrice * quantity;
    var days = baseDays * quantity;

    items.push({
      title: baseTitle,
      qty: quantity,
      sum: total,
      extra: false
    });

    $form.find('input[name="extra"]:checked').each(function () {
      var $extra = $(this);
      var extraPrice = Number($extra.data('price'));
      var extraDays = Number($extra.data('days'));

      total += extraPrice;
      days += extraDays;

      items.push({
        title: $extra.data('title'),
        qty: 1,
        sum: extraPrice,
        extra: true
      });
    });

    $('#quantity-value').text(quantity);
    $('#total').text(formatMoney(total));
    $('#days').text(formatDays(days));

    var $breakdown = $('#breakdown').empty();

    items.forEach(function (item) {
      var $row = $('<li>').addClass('summary__item');
      if (item.extra) {
        $row.addClass('summary__item--extra');
      }

      var $name = $('<span>')
        .addClass('summary__item-name')
        .text(item.title + (item.qty > 1 ? ' × ' + item.qty : ''));

      var $price = $('<span>')
        .addClass('summary__item-price')
        .text(formatMoney(item.sum));

      $row.append($name, $price);
      $breakdown.append($row);
    });
  }

  $form.on('input change', updateEstimate);

  $('#reset-estimate').on('click', function () {
    $form[0].reset();
    updateEstimate();
  });

  updateEstimate();
})(jQuery);
