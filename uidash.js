/*
  This file is part of UIDASH.JS.

  UIDASH.JS is free software: you can redistribute it and/or modify it under the terms
  of the GNU Lesser General Public License as published by the Free Software Foundation,
  either version 3 of the License, or (at your option) any later version.

  UIDASH.JS is distributed in the hope that it will be useful, but WITHOUT ANY
  WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
  PARTICULAR PURPOSE.  See the GNU Lesser General Public License for more details.

  You should have received a copy of the GNU Lesser General Public License along with
  UIDASH.JS. If not, see <http://www.gnu.org/licenses/>.
*/
function uidash_click_tab(moi) { // {{{
  $(moi).trigger('click');
} // }}}

function uidash_close_tab(moi){
  var tab = $(moi).parent();
  var active = tab.attr('data-tab');
  var tabbed = tab.parent().parent();
  var is_inactive = tab.hasClass('inactive');
  tab.remove();
  tabbed.children('ui-content').children('*[data-belongs-to-tab=' + active + ']').remove();
  if (!is_inactive)
    uidash_click_tab(tabbed.children('ui-tabbar').children('ui-tab.default'));
  uidash_fit_tabbar(tabbed.children('ui-tabbar'));
}

function uidash_add_close(moi) {
  $(moi).append($('<ui-close>✖</ui-close>'));
}

function uidash_empty_tab_contents(id) {
  $('ui-content ui-area[data-belongs-to-tab=' + id + ']').empty();
}

function uidash_add_tab(tabbed,title,id,closeable,additionalclasses) {
  additionalclasses = typeof additionalclasses !== 'undefined' ? additionalclasses : '';
  var tabbar = $(tabbed).children('ui-tabbar');
  var existing = tabbar.children('ui-tab[data-tab=' + id + ']');
  if (existing.length > 0) {
    uidash_activate_tab(existing);
    return false;
  } else {
    var instab = $("<ui-tab class='inactive" + (closeable ? ' closeable' : '') + (additionalclasses == '' ? '' : ' ' + additionalclasses) + "' data-tab='" + id + "'>" + title + "</ui-tab>");
    var insarea = $("<ui-area data-belongs-to-tab='" + id + "' class='inactive'></ui-area>");
    tabbar.children('ui-behind').before(instab);
    $(tabbed).children('ui-content').append(insarea);
    uidash_add_close(instab);
    uidash_fit_tabbar(tabbar);
    return true;
  }
}
function uidash_add_tab_active(tabbed,title,id,closeable,additionalclasses) {
  var state = uidash_add_tab(tabbed,title,id,closeable,additionalclasses);
  if (state) { uidash_activate_tab($(tabbed).children('ui-tabbar').children('ui-tab[data-tab=' + id + ']')); }
  return state;
}

function uidash_clone_tab(tabbar,original,title,id,closeable,additionalclasses) {
  additionalclasses = typeof additionalclasses !== 'undefined' ? additionalclasses : '';
  var instab = $("<ui-tab class='inactive" + (closeable ? ' closeable' : '') + (additionalclasses == '' ? '' : ' ' + additionalclasses) + "' data-tab='" + id + "' id='tab_" + id + "'>" + title + "</ui-tab>");
  var insarea = original.clone();
  insarea.attr("data-belongs-to-tab",id);
  insarea.attr("class","inactive");
  $(tabbar).children('ui-behind').before(instab);
  $(tabbar).parent().children('ui-content').append(insarea);
  uidash_add_close(instab);
  uidash_fit_tabbar(tabbar);
}

function uidash_fit_tabbar(tabbar) {
  var bar = $(tabbar);
  if (bar.length == 0 || !bar[0].isConnected || !bar.parent().is('ui-tabbed, ui-rest')) return;
  var burger = bar.children('ui-burger');
  var behind = bar.children('ui-behind');
  if (behind.length > 0) {
    if (burger.next()[0] !== behind[0]) { behind.before(burger); }
  } else if (burger.next().length > 0) {
    bar.append(burger);
  }
  bar.children('ui-tab.collapsed').removeClass('collapsed');
  var candidates = bar.children('ui-tab.inactive').not('.switch').get().reverse().concat(bar.children('ui-tab').not('.inactive, .switch').get());
  for (const tab of candidates) {
    if (bar[0].scrollWidth <= bar[0].clientWidth) break;
    $(tab).addClass('collapsed');
  }
  if (bar[0].uidash_observer) { bar[0].uidash_observer.takeRecords(); }
}

function uidash_burger_menu(e) {
  var menu = $('body > div.menu.uidash_burger');
  if (menu.length == 0) {
    menu = $("<div class='menu uidash_burger'></div>");
    $('body').append(menu);
  }
  menu.empty();
  $(e.currentTarget).parent().children('ui-tab.collapsed').each(function(){
    var label = $(this).clone();
    label.children('ui-close').remove();
    menu.append($("<div class='menuitem'></div>").html(label.html()).data('tab', this));
  });
  new CustomMenu(e).menu(menu, function(item){ uidash_activate_tab($(item).closest('div.menuitem').data('tab')); });
}

(function($) { //{{{
  function tabbar_min_width(area) {
    var tabbar = area.children('ui-tabbar');
    if (tabbar.length == 0) return 0;
    return tabbar.outerWidth(true) + area.outerWidth() - area.width();
  }

  $.fn.dragcolumn = function() {
    this.each(function(){
      var drag = $(this);
      var prev = drag.prev();
      var next = drag.next();

      drag.on("pointerdown", function(e) {
        drag.data('flex', [prev.get(0).style.flex, next.get(0).style.flex]);
        drag.addClass('draggable');
        $('body').addClass('drag-in-progress');
        $(document).one("pointerup pointercancel", function(e) {
          drag.removeClass('draggable');
          $('body').removeClass('drag-in-progress');
          e.preventDefault();
        });
        e.preventDefault();
      });

      $(document).on("pointermove", function(e) {
        if (!drag.hasClass('draggable'))
          return;

        // Assume 50/50 split between prev and next then adjust to
        // the next X for prev
        var total = prev.outerWidth() + next.outerWidth();
        var pos = e.pageX - prev.offset().left;

        const autoclose_distance = 10;
        if (next.children('ui-tabbar').children('ui-tab.switch').length > 0 && pos > total - tabbar_min_width(next) - autoclose_distance * parseFloat(next.css('font-size'))) {
          drag.removeClass('draggable');
          $('body').removeClass('drag-in-progress');
          prev.css('flex', drag.data('flex')[0]);
          next.css('flex', drag.data('flex')[1]);
          next.addClass('off');
          e.preventDefault();
          return;
        }
        if (pos > total - tabbar_min_width(next)) {
          pos = total - tabbar_min_width(next);
        }

        var leftPercentage = pos / total;
        var rightPercentage = 1 - leftPercentage;

        prev.css('flex', leftPercentage.toString());
        next.css('flex', rightPercentage.toString());

        e.preventDefault();
      });

      $(window).on("resize", function() {
        if (next.hasClass('off') || next.children('ui-tabbar').children('ui-tab.switch').length == 0) return;
        if (next.outerWidth() < tabbar_min_width(next) + 10 * parseFloat(next.css('font-size'))) {
          next.addClass('off');
        }
      });
    });
  }
  $.fn.dragresize = function() {
    var drag = $(this);
    var prev = drag.prev();
    var next = drag.next();
    var initpos = 0;
    var pheight = 0;
    var nheight = 0;

    this.on("pointerdown", function(e) {
      drag.addClass('draggable');
      initpos = e.pageY;
      if ($("ui-content",prev).length > 0) {
        pheight = $("ui-content",prev).height();
      }
      if (prev.prop("tagName") == 'UI-PART' && next.prop("tagName") == 'UI-PART') {
        pheight = prev.height();
        nheight = next.height();
      }
      $(document).one("pointerup pointercancel", function(e) {
        drag.removeClass('draggable');
        e.preventDefault();
      });
      e.preventDefault();
    });

    $(document).on("pointermove", function(e) {
      if (!drag.hasClass('draggable'))
        return;

      var ppos = pheight - (initpos - e.pageY);
      if (ppos < 0) ppos = 0;
      var npos = nheight + (initpos - e.pageY);
      if (npos < 0) npos = 0;

      if ($("ui-content",prev).length > 0) {
        $("ui-content",prev).css('height', ppos.toString());
      }
      if (prev.prop("tagName") == 'UI-PART' && next.prop("tagName") == 'UI-PART') {
        prev.css('height', ppos.toString());
        if (prev.height() > ppos) {
          prev.css('height', prev.height().toString());
          next.css('height', next.height().toString());
        } else {
          next.css('height', npos.toString());
          if (next.height() > npos) {
            prev.css('height', prev.height().toString());
            next.css('height', next.height().toString());
          }
        }
      }

      e.preventDefault();
    });

    if (prev.prop("tagName") == 'UI-PART' && next.prop("tagName") == 'UI-PART') {
      // do complex shit to check if layouting is already done
      const observer = new ResizeObserver((entries, obs) => {
        const rect = prev.get(0).getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          obs.disconnect();
          prev.css('height', prev.get(0).getBoundingClientRect().height.toString());
          next.css('height', next.get(0).getBoundingClientRect().height.toString());
        }
      });
      observer.observe(prev.get(0));
    }
  }
})(jQuery); //}}}

function uidash_activate_tab(moi) { // {{{
  var active = $(moi).attr('data-tab');
  var tabbed = $(moi).parent().parent();
  var tabs = tabbed.children('ui-tabbar').children('ui-tab');
  var areas = tabbed.children('ui-content').children('*[data-belongs-to-tab]');
  tabs.removeClass("inactive");
  areas.removeClass("inactive");
  tabs.not('.switch').each(function(){
    var b = $(this).attr('data-tab');
    if (b != active) {
      $(this).addClass("inactive");
      areas.filter('[data-belongs-to-tab=' + b + ']').addClass("inactive");
    }
  });
  if (tabbed.hasClass('off')) { tabbed.toggleClass('off'); }

  document.dispatchEvent(new CustomEvent("uidash:activate_tab", {"detail": { "tabbed": tabbed, "active": active }, "bubbles":true, "cancelable":false}));
} // }}}
function uidash_toggle_vis_tab(moi) {// {{{
  if ($(moi).length > 0 && $(moi)[0].nodeName == 'UI-TABBED') {
    var tabbed = $(moi);
  }
  if ($(moi).length > 0 && $(moi)[0].nodeName == 'UI-TAB') {
    var tabbed = $(moi).parent().parent();
  }
  if (tabbed) {
    tabbed.toggleClass('off');
  }
}// }}}

$(document).ready(function() {
  if (!($.browser.name == "Firefox" && $.browser.version >= 20) && !($.browser.name == "Chrome" && $.browser.version >= 30) && !($.browser.name == "Safari" && $.browser.version >= 500)) {
    $('body').children().remove();
    $('body').append('Use Firefox >= 20.0 or Chrom(e|ium) >= 30. Use Firefox if possible. Dont support the errosion of our freedom.');
  }
  $('*[is=x-ui-] ui-rest > ui-content > ui-resizehandle').dragcolumn();
  $('*[is=x-ui-] > ui-resizehandle').dragresize();
  $('*[is=x-ui-] ui-rest > ui-content > ui-area > ui-resizehandle').dragresize();
  $(document).on('click','ui-tabbar ui-tab.switch',function(){uidash_toggle_vis_tab(this);});
  $(document).on('click','ui-tabbar ui-tab:not(.switch)',function(){uidash_activate_tab(this);});
  uidash_add_close($('ui-tabbar ui-tab.closeable'));
  $(document).on('click','ui-tabbar ui-tab.closeable ui-close',function(){uidash_close_tab(this);});
  $(document).on('click','ui-tabbar > ui-burger',uidash_burger_menu);
  $(document).on('contextmenu','ui-resizehandle, ui-tabbar ui-tab',false);
  document.addEventListener('uidash:activate_tab',function(e){ uidash_fit_tabbar(e.detail.tabbed.children('ui-tabbar')); });
  var bars = $('ui-tabbed > ui-tabbar, ui-rest > ui-tabbar');
  bars.each(function(){
    var bar = this;
    $(bar).append($('<ui-burger title="more tabs"></ui-burger>'));
    new ResizeObserver(function(){ uidash_fit_tabbar(bar); }).observe(bar);
    var mo = new MutationObserver(function(){ uidash_fit_tabbar(bar); });
    mo.observe(bar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] });
    bar.uidash_observer = mo;
  });
  document.fonts.ready.then(function(){ bars.each(function(){ uidash_fit_tabbar(this); }); });
});
