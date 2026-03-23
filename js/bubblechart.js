// bubblechart.js

// SVG dimensions
var width = 900;
var height = 500;

// Create SVG container
var container = d3.select("#chart")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

// Load GeoJSON data
d3.json("data/Chatham_municipalities.geojson").then(function(data){

    // Convert GeoJSON to simple array using Pop_2024
    var cityPop = data.features.map(d => ({
        city: d.properties.City,
        population: d.properties.Pop_2024
    }));

    console.log("City Population Data:", cityPop);

    // Min and max population
    var minPop = d3.min(cityPop, d => d.population);
    var maxPop = d3.max(cityPop, d => d.population);

    // Scales
    var y = d3.scaleLinear()
        .domain([0, maxPop])
        .range([height - 50, 50]); // invert so bigger populations go up

    var rScale = d3.scaleSqrt()
        .domain([0, maxPop])
        .range([5, 50]); // circle radius

    var color = d3.scaleLinear()
        .domain([minPop, maxPop])
        .range(["#FDBE85", "#D94701"]); // light → dark orange

    // Horizontal positioning
    var xPositions = [];
    var padding = 60; // space between circles

    cityPop.forEach((d, i) => {
        if (i === 0) {
            xPositions.push(rScale(d.population) + 100); // start from left padding
        } else {
            let prev = xPositions[i-1];
            let prevRadius = rScale(cityPop[i-1].population);
            let currRadius = rScale(d.population);
            xPositions.push(prev + prevRadius + currRadius + padding);
        }
    });

    // Vertical axis
    var yAxis = d3.axisLeft(y);
    container.append("g")
        .attr("class", "axis")
        .attr("transform", "translate(80,0)")
        .call(yAxis);

    // Format numbers
    var format = d3.format(",");

    // Circles
    container.selectAll(".circles")
        .data(cityPop)
        .enter()
        .append("circle")
        .attr("class", "circles")
        .attr("id", d => d.city)
        .attr("r", d => rScale(d.population))
        .attr("cx", (d,i) => xPositions[i])
        .attr("cy", d => y(d.population))
        .style("fill", d => color(d.population))
        .style("stroke", "#000");

    // Labels
    var labels = container.selectAll(".labels")
        .data(cityPop)
        .enter()
        .append("text")
        .attr("class", "labels")
        .attr("y", d => y(d.population) - rScale(d.population) - 4) // vertical above circle
        .attr("text-anchor", "start");

    // First line: city name
    labels.append("tspan")
        .attr("class", "nameLine")
        .attr("x", (d,i) => xPositions[i] + rScale(d.population) + 5)
        .text(d => d.city);

    // Second line: population
    labels.append("tspan")
        .attr("class", "popLine")
        .attr("x", (d,i) => xPositions[i] + rScale(d.population) + 5)
        .attr("dy", "18")
        .text(d => "Pop. " + format(d.population));

});