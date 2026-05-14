// These are used by the feed api to handle user auth requirements
feed.apikey = apikey;

// Hide the config button if in public view
if (!sessionwrite) $(".config-open").hide();

// Used by the apps module configuration library to build the app configuration form
config.app = {
    "oven_temp": {
        "type": "feed",
        "autoname": "oven_temp",
        "engine": "5",
        "description": "Pizza oven temperature in &deg;F"
    }
};

// Fetch user feed list
config.feeds = feed.list();

config.initapp = function () {
    init()
};
config.showapp = function () {
    show()
};
config.hideapp = function () {
    clear()
};

// ----------------------------------------------------------------------
// APPLICATION
// ----------------------------------------------------------------------

// Graph variables
var series = [];

var options = {
    canvas: true,
    lines: {
        show: true,
        fill: 0.2,
        lineWidth: 2
    },
    xaxis: {
        mode: "time",
        timezone: "browser"
    },
    yaxis: {
        tickFormatter: function (val) { return val.toFixed(0) + " °F"; }
    },
    grid: {
        show: true,
        color: "#aaa",
        borderWidth: 0,
        hoverable: true
    },
    legend: {
        show: false
    },
    selection: {
        mode: "x",
        color: "#555"
    }
};

// used for tooltip
var previousPoint = null;

config.init();

function init() {

}

function show() {
    $(".ajax-loader").hide();
    resize();
    updater();
    updaterinst = setInterval(updater, 10000);

    // Starting view
    view.end = +new Date;
    meta = feed.getmeta(config.app.oven_temp.value);
    // Limit end time to feed end time
    if (view.end * 0.001 > meta.end_time) {
        view.end = meta.end_time * 1000;
    }
    // Set start time to 1 day ago
    view.start = view.end - (3600000 * 24.0 * 1);

    load();
}

function load() {
    // Calc interval
    view.calc_interval(800);

    // Fetch data (feedid,start,end,interval,average,delta,skipmissing,limitinterval)
    data = feed.getdata(config.app.oven_temp.value, view.start, view.end, view.interval, 1, 0, 0, 0);

    // Find peak temperature in the viewing window
    var max = null;
    for (var z in data) {
        if (data[z][1] != null && (max === null || data[z][1] > max)) max = data[z][1];
    }
    $("#maxwindow").html(max !== null ? max.toFixed(0) : "---");

    // Graph options
    options.xaxis.min = view.start;
    options.xaxis.max = view.end;
    // Draw graph
    series = [];
    series.push({
        label: config.app.oven_temp.autoname,
        data: data,
        color: "#e8431f"
    });

    draw();
}

function draw() {
    $.plot($('#graph'), series, options);
}

function updater() {
    var oven = config.app.oven_temp.value;
    var feeds = feed.listbyid();
    $("#tempnow").html((feeds[oven].value * 1).toFixed(0));
}

function resize() {
    if ($('#app-block').is(":visible")) {
        draw();
    }
}

function clear() {
    clearInterval(updaterinst);
}

// Graph navigation buttons
$("#zoomout").click(function () { view.zoomout(); load(); });
$("#zoomin").click(function () { view.zoomin(); load(); });
$('#right').click(function () { view.panright(); load(); });
$('#left').click(function () { view.panleft(); load(); });

$('.time').click(function () {
    view.timewindow($(this).attr("time") / 24.0);
    load();
});

// Tooltip code
$('#graph').bind("plothover", function (event, pos, item) {
    if (item) {
        if (previousPoint != item.datapoint) {
            previousPoint = item.datapoint;
            $("#tooltip").remove();

            var itemTime = item.datapoint[0];
            var itemValue = item.datapoint[1];

            if (itemValue != null) itemValue = itemValue.toFixed(0);
            tooltip(item.pageX, item.pageY, itemValue + "°F<br>" + tooltip_date(itemTime), "#fff", "#000");
        }
    } else $("#tooltip").remove();
});

$('#graph').bind("plotselected", function (event, ranges) {
    view.start = ranges.xaxis.from;
    view.end = ranges.xaxis.to;
    load();
});

$(window).resize(function () {
    resize();
});

// ----------------------------------------------------------------------
// App log
// ----------------------------------------------------------------------
function app_log(level, message) {
    if (level == "ERROR") alert(level + ": " + message);
    console.log(level + ": " + message);
}
