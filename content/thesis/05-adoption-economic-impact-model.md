---
title: "Adoption and economic impact model"
chapter: 5
slug: adoption-economic-impact-model
sourcePages: "55-86"
---

last decade, it was unstoppable, no amount of media or politicians’ manipulation could stop it, and anyone who analysed the issue from an objective point of view saw it coming.

# 5. Adoption and economic impact model

The practical part of this master thesis consists of a simulation model for the rate of adoption and economic impact that the deployment of the Robotaxi network may have. The model is flexible and the user can edit the input variables of the model, this is crucial because there is a wide range of opinions on many of the most relevant variables, and it is important for the model to be able to adapt to the different possible scenarios. The objective it is not to predict the future but creating a model where everyone can input their predictions and get the potential results in return. Nevertheless, for analysing the output of the model conservative input data will be used, this data is based on Tesla’s projections, electric vehicle experts, the current state of the technology and the industry’s competitive landscape.

## 5.1 Methodology

### 5.1.1 Monte Carlo simulation

Stanislaw Ulam and John von Neumann developed a mathematical technique for estimating the probability of outcomes of an uncertain event in the context of World War II (IBM Cloud Education, 2020). The name for this multiple probability simulation approach derives from the city of Monaco, famous for its casino, mainly because both the casino and the technique rely on the introduction of random variables to achieve their objective (Johansen, 2010) Monte Carlo simulations have been implemented in many different industries such as finance, sales, engineering, science, logistics, etc. (Amar, 2006; Banomyong & Sopadang, 2010; Kalkhoran & Glantz, 2015; Manly, 2018). There is uncertainty, ambiguity, and variability in every aspect of life and work, and simulation of the different possible outcomes, based on a predefined set of input variables with a probabilistic distribution, gives a very useful outlook on the potential risks and opportunities to take better decisions. It is a very appropriate tool for model with complex structures, where there are many variables that influence each other and also outside factors which are difficult or impossible to predict. For this type of model traditional techniques are not capable of estimating to the same degree the infinite range of possible outcomes. The model created requires that assumptions are developed about the probability distribution of the relevant variables which have an inherent uncertainty. There are many kinds of probability distributions, in the Wikipedia (2021) page for “List of probability distributions” there are over 180 distributions listed. The most common one, which is the one used in this model, is the normal distribution, also known as Gaussian or “bell curve”. The user simply defines the mean and standard deviation for the distribution. It is symmetric, and many things in nature and society follows this distribution. For each input variable also maximum and minimum have been introduced as a safeguard to make sure that each simulation is inside the realm of possibilities. There are also variables that have clear limits because of their nature, for example prices can’t be negative, Robotaxi deployment date can’t be in the past, or there are some values that are so unlikely that should not be considered. A very important advantage of the Monte Carlo simulation over other modelling techniques is that not only outputs what is possible but how likely it is to happen. Since the whole model is represented in numerical data structures it is very easy to generate a visual representation of the results, which is very useful for sharing the insights generated with other stakeholders in the project.

This is out of the scope of the current project, but a sensitivity analysis can be carried out on the input variables, this way it is possible to identify which ones have the biggest influence, which is a very important insight for better decision making. There are some known disadvantages of the Monte Carlo simulation method, one significant aspect is that it is computationally inefficient, this is relevant for big and complex models, where the large amount of variables may require a lot of time to output the results. It should also be considered that the input variables and their relationships must be carefully developed because the technique is very sensitive, the quality of the output relies heavily on the quality of the input.

### 5.1.2 Python model

The programming language chosen to carry out the simulation is Python after careful research considering both the interests of the project and personal. The reasons for the selection of this language as the basis for the model are the following. It is one of the most used programming languages in the world (Stack Overflow, 2020), this means that the ecosystem builds around it is mature, the documentation is of very high quality and there is a huge community of developers that have written tutorials, answered questions, created courses, etc. It is a very high-level programming language, which means that it is easy to read. This is relevant in the context of a master thesis, since this will help other people to build on top of this project and also understand, use, or edit the model itself. The significant indentation forces the developer to keep the code tidier, which combined with the simple syntax makes it a very good choice for the project. There are a seemingly infinite number of libraries, but the ones for data science and data manipulation are very robust and have a proven track record. The module for Statistical functions from the library SciPy has been used is used in this project to generate the random probability distribution for the input data. The main data structure use for the model is DataFrame by the library pandas, which is a two-dimensional tabular data object, made for data manipulation and includes indexing out of the box. This library has also been used to read the input data from CSV files. The other relevant library used is Matplotlib, a very powerful plotting library, which generates the necessary graphs to visualize the output of the model in order to draw insights from them. All these libraries have a very large set of tools and functions, only a tiny fraction of those, the necessary ones for the project have been used. Python can be used for multiple applications, not only data science or data analytics, but it is also very powerful language for web development, with the use of frameworks like Django or Flask state of the art web applications can be developed. This also would allow to easily replicate the Monte Carlo simulation model in an interactive website, which would be beneficial for sharing purposes. Other relevant applications for python include artificial intelligence, game development, automation, software development, etc. Interactive computing is a very powerful tool for any data exploratory project, it helps with the visualization, sharing and editing of the executable code for rapid testing and prototyping. The software chosen for this was Jupyter Notebook, where the model was developed, allowing for a step by step run of the model for visualizing and understanding how it was developed. The software consists of a shareable web application which supports executable code, visualization, and comments.

## 5.2 Model description

The Monte Carlo simulation has been used before in the finance industry for modelling complex systems with high uncertainty before (Mcleish, 2005) this is why it was a good fit for this project

### 5.2.1 Variables

**Number of simulations**

The first variable which will be discussed is the number of simulations; the more simulations the better results because of the Monte-Carlo technique, but it must be considered that simulation time is not linear because of the data structure and calculations. Therefore, it is advisable to use a lower number of simulations to test multiple situations and set a high number once you find a configuration that you want to analyse in detail.

**Years to simulate**

The next variable explained is the timespan simulated, so the years, the farther into the future the less accurate the results will be because more unexpected events or changes in the industry may occur. This is why up to 2030 is a good timespan, this is even the last year where guidance has been given by Tesla regarding their production goal.

**Regions or areas**

Only relevant “regions” will be considered for this analysis: USA, China, Europe, Canada & APAC excluding China. This are the areas with the most potential in the short to medium term because of purchasing power and current factories developed or being developed in the area.

**Price per mile**

Regarding the economic repercussions of the Robotaxi network, the price will pay a big role, so the price per mile must be chosen carefully considering the competitive environment, expected demand and pricing power of Tesla. The price per mile for China & APAC is independent because this market is much more competitive, it has different regulations and most importantly, lower salaries for drivers, so in order to be stay competitive the service will most probably need to have a significantly lower price. Europe, USA, and Canada have a very similar market; therefore, the Price/Mile can be supposed to be the same in order to simplify the model. The price will adapt to offer and demand, just like the current system that Uber has, but the average expected price must be estimated.

**Cost per mile**

In order to know what is the expected profit that the car owners may have once the service is deployed, it is necessary to try to estimate what will their costs be, which would include the depreciation of the car, electricity, and maintenance. These costs are much lower than the equivalent for an internal combustion engine car, but they are relevant and must be taken into account. According to Tesla (2019b) the average cost to run a Robotaxi should under $0.18 dollars including the necessary overhead.

**Platform fee**

Tesla will take a cut out of the price of the service; this platform fee will directly impact the revenue of the company. This number will heavily depend on the demand and competitors in the areas of operation, because it represents a significant portion of the final price. Most probably it will be similar to the cut that platform like app stores take currently from the apps, which is around 30%, but it could be higher, especially in the first years of operation.

**Operation time**

The service will not operate 24 hours per day, because there is no demand for it and cars needs time for charging for instance. Therefore, the expected average hours of operation per day for cars in the network must be estimated. Personal use of the car by the owner and the time of low demand should be considered. Some users may not put their cars into the network to the network for various reasons, travelling, emergencies, busy day, etc. So, the days per week is another variable to take into account.

**Miles per hour**

The amount of miles that the cars will do during operation needs to be calculated, in order to achieve this, a simple but accurate way is to use the average miles/hour that the Robotaxis will have during the service. It needs to be taken into account how much of the traffic will be in inner cities and between cities because this would radically change the result.

**Occupancy rate**

Uber is taking clients approximately 40% of the time, the rest is what it is called “deadheading” (California Air Resources Board, 2019), when the car is circulating but without any client on board, waiting for the next ride to be booked. Tesla Robotaxi network will have the same issue, it is impossible for the car to be used by clients 100% of the time. Obviously with their expertise on artificial intelligence they will most likely develop an algorithm which will greatly optimise routes and balance offer and demand, but it will never be one hundred percent occupancy rate.

**Network participation**

Allowing strangers to use your car is not a common practise nowadays, in spite of the positive trend of similar services like carpooling, short-term rentals of main residence, it is far from mainstream. Not all Tesla owners will want to participate in the network, for this abovementioned reason, or maybe just because they don’t need the money and prefer to have their car available 100% of the time for themselves. Taking these facts into consideration the variable network participation is being use.

**Average car lifespan**

Cars have a finite service life, according (Held et al., 2021) the average lifespan of cars in Western Europe is 18,1 years. ICE cars are complex machines with thousands of moving pieces, whereas electric cars car very few moving pieces. The battery is anyway, most probably, the main point of failure because of degradation. Currently the average capacity retention after 200.000 miles rounds the 90% (Tesla, 2021c), which is optimistic, which combined with improvements in battery technology will make electric cars last for a long time, Tesla’s objective is to build in the near future the “million miles battery” (Shirouzu & Lienert, 2020). Using the average car lifespan, the cars are discontinued and subtracted from the available cumulative car count.

**Production distribution**

Each region will have a different delivery distribution based on demand, strategic decisions, and average selling price. This is why there is a need to put into numbers the production distribution which will be sold in each area.

**Production growth**

The most relevant metric for the future of Tesla is production growth, over the years analyst have failed to assess the growth of Tesla, only in the last two years they have started to see the exponential trend in Tesla’s production capacity. According to their guidance, they plan to grow around 50% in the coming years, with the goal of producing 20 million cars in 2030 (Tesla, 2020). Based on this it must be decided what is the probability distribution for the future production projected growth. Tesla can produce millions of cars per year, but if they do not achieve real autonomous driving the potential of the Robotaxi network will not be realized. Therefore, the date for the open release of the fully autonomous Level 4 driving automation ride-hailing network is relevant for the rate of adoption of the technology and effects on society and competition. In terms of economic impact, it is not as relevant, especially in the short term, because the cumulative number of cars in the future will dwarf the number of cars available in the short term because of the growth in production.

Table 7: Monte-Carlo simulation model variables properties

| Variable Name | Number/List | Probability Distribution: Number | Probability Distribution: By year | Probability Distribution: By area |
| --- | --- | --- | --- | --- |
| Simulations | x |  |  |  |
| Years | x |  |  |  |
| Regions | x |  |  |  |
| Price/Mile |  | x |  |  |
| Price/Mile for APAC & China |  | x |  |  |
| Cost/Mile |  | x |  |  |
| Platform Fee |  | x |  |  |
| Hours/Day |  | x |  |  |
| Days/Week |  | x |  |  |
| Miles/Hour |  | x |  |  |
| Occupancy Rate |  | x |  |  |
| Network Participation |  | x |  |  |
| Car Lifespan |  | x |  |  |
| Production Distribution |  |  |  | x |
| Production Growth |  |  | x |  |
| Robotaxi Deployment |  | x |  |  |

### 5.2.2 Calculations

**Miles per car**

Combining multiple variables defined previously it is possible to create a new metric for each simulation which is very useful for the calculation of other results, this is the miles per car per year that the Robotaxis are being use by clients, and the formula would be the following:

$$\text{Miles per car per year} = 52 \, \frac{\text{weeks}}{\text{year}} \ast \frac{\text{Days}}{\text{week}} \ast \frac{\text{Hours}}{\text{day}} \ast \frac{\text{Miles}}{\text{hour}} \ast \text{\%ocupacy}$$

**Car production**

In order to get a correct probability distribution for the production distribution per area, what it has been used is function which divides each area percentage by the total sum of all of them for each simulation. This produces a result with almost the same average and standard deviation as the input.

```python
def get_standarise_percentages(dictionary):
    for year in years:
        for i in simulation_list:
            total_sum=0
            for area in dictionary.keys():
                total_sum+=dictionary[area][year][i]
            for area in dictionary.keys():
                dictionary[area][year][i]=dictionary[area][year][i]/total_sum
    return dictionary
```

Once the growth projection and production for 2021 is available the future production can be calculated. This is as simple as simulating the growth per year based on the probability distribution provided by the user and using this to increase production each year by that amount using 2021 as the first value.

$$\text{Production}[year][i] = \text{Production}[year-1][i] \ast \text{Growth}[year][i]$$

$$\text{ProductionPerArea}[area][year][i] = \text{Production}[year][i] \ast \text{PercentageProduction}[area][year][i]$$

**Discontinued cars**

Once production has been calculated, the combination of this variable with the average lifespan of the cars, which is one of the input variables, outputs the discontinued cars per year. Since the number of average lifespan years is a rational number and not a whole number, the share of production to the decimal part must be taken into account too, which would correspond to the previous year.

$$\text{Lifespan Year}[i] = \text{year} - \text{Floor}(\text{Avg Lifespan}[i])$$

$$\text{Partial Lifespan Year}[i] = \text{Avg Lifespan}[i] \,\%\, 1$$

$$\text{Discontinued Cars}[area][year][i] = \text{Producion}[area][\text{Lifespan Year}[i]][i] \ast (1 - \text{Partial Lifespan Year}[i]) + \text{Producion}[area][\text{Lifespan Year}[i] - 1][i] \ast \text{Partial Lifespan Year}[i]$$

**Cumulative cars**

Once the two previous metrics are ready it is very easy to calculate the cumulative number of cars by Tesla on the road.

$$\text{Cumulative Cars}[area][year][i] = \text{Cumulative Cars}[area][year-1][i] + \text{ProductionPerArea}[area][year][i] - \text{Discontinued Cars}[area][year][i]$$

**Robotaxi deployment date**

In order to simulate the Robotaxi deployment date it is necessary to convert the input data for the probability distribution into timestamps which can be simulated with the function developed for obtaining the random values based on the input. The function datetime.timestamp is used to get the Unix time for the dates. Once it has been converted to Unix time and done the simulation, it is possible to convert it back to regular datetime type for later use in the model as the time axis.

**Robotaxi miles**

A very relevant metric, which is quite easy to compute with the variables and calculations explained, is the total amount of miles driven by the Tesla Robotaxi network. In this formula, Percentage Robotaxi per Year is the amount of Robotaxi time deployed per year, to account for the right percentage the year of deployment and no Robotaxi the years previous to that one.

$$\text{Robotaxi Miles}[area][year][i] = \text{Cumulative Cars}[area][year][i] \ast \text{Miles per Car}[i] \ast \text{Network Participation}[i] \ast \text{Percentage Robotaxi per Year}[area][year][i]$$

**Tesla’s revenue**

In terms of economic impact, the first output which will be discussed is the revenue for the company, the formula for it is the following:

$$\text{Revenue}[area][year][i] = \text{Price per Mile}[i] \ast \text{Platform Fee}[i] \ast \text{Robotaxi Miles}[area][year][i]$$

**Car’s owner revenue**

A very similar output is the car’s owner revenue. According to Tesla this figure should be around 30.000$ per year and it is also a simple calculation:

$$\text{Car's owner Revenue}[i] = \text{Miles per Car}[i] \ast (\text{Price per Mile}[i] \ast (1 - \text{Platform Fee}[i]) - \text{Cost per Mile}[i])$$

**Robotaxi miles over VMT in the US**

Some of the metrics calculated allow for the estimation of interesting outputs very easily. A good example is to calculate the percentage of Vehicles Miles Travelled (VMT) in the US. To make it more realistic, in the simulation an ARIMA model has been used to predict the future VMT based on the data from 1970 until 2019 (U.S. Department of Energy, 2021), which is equal to 3.26 trillion miles as of 01/12/2019.

$$\text{Percentage Robotaxi over VMT}[year][i] = \frac{\text{Robotaxi Miles}[\text{'USA'}][year][i]}{\text{VMT}[year]}$$

**CO2 saved**

The tons of CO2 saved have also been calculated. This calculation is supposing that the Robotaxi miles are replacing internal combustion engine cars. The first step was to get the difference in CO2 emission per mile driven, considering the total lifecycle and electric grid mix, between internal combustion engines (Bieker, 2021) using this data it is trivial to calculate the tons of CO2 saved by the Robotaxi Network.

$$\text{CO}_2\text{ saved}[area][year][i] = \text{Robotaxi Miles}[area][year][i] \ast (\text{CO}_2\text{ ICE per Mile} - \text{CO}_2\text{ EV per Mile})$$

**CO2 saved over CO2 produced**

Once the CO2 saved is calculated it is easy to find out what percentage of the total CO2 emissions by region, using 2021 context (Ritchie & Roser, 2020), which will not be emitted to the atmosphere. This gives a good perspective on the potential impact for the environment.

$$\text{Percentage CO}_2\text{ saved over total}[area][year][i] = \frac{\text{CO}_2\text{ saved}[area][year][i]}{\text{CO}_2\text{ produced}[area]}$$

**Economic savings derived from health-related issues**

As it has been previously exposed in the implications the pollution in cities have not also a health impact in people’s lives but also an economic one because of the medical help required. According to Holmes-Gen & Barret (2016), each gallon of gas has an extra cost of $1.3. Considering this data, it is possible to calculate the savings on just this metric by adding the average miles per gallon consumption into the equation, which is 25.4 (United States Environmental Protection Agency, 2021).

$$\text{Savings Polution USA}[year][i] = \text{Robotaxi Miles}[\text{'USA'}][year][i] \ast \frac{1.3}{25.4} \ast (\text{CO}_2\text{ICE per Mile} - \text{CO}_2\text{ EV per Mile}) / \text{CO}_2\text{ICE per Mile}$$

1.3

25.4

**Cars displaced per year**

According to the U.S. Department of Transportation Federal Highway Administration (2018), the average miles driven per year per driver are 13476, which means that the calculation the numbers of cars displaced by the Robotaxi network can be done. This metric is not perfect because the driven miles will increase because of the cheaper price and easier access to transportation, but it is still a good indicative of the potential impact of the service.

$$\text{Cars displaced}[year][i] = \frac{\text{Robotaxi Miles}[\text{'USA'}][year][i]}{13476}$$

13476

To calculate the capability for displacement that each Robotaxi car has metric the number of Robotaxis in the network have been calculated.

$$\text{Robotaxies in the network}[year][i] = \text{Cummulative Cars}[\text{'USA'}][year][i] \ast \text{Network Participation}[i]$$

$$\text{Displacement Coefficient}[year][i] = \frac{\text{Cars displaced}[year][i]}{\text{Robotaxies in the network}[year][i]}$$

**Potential time savings**

Once people do not need to pay attention by driving, many hours will suddenly become available, these hours will devoted be to entertainment, work, social time, etc. In the US the average driver spends 50.6 minutes driving every day, which is equal to almost 13 days and around 3.5% of the time (Tefft, 2017). Using the Robotaxi miles and average miles per hour the time that will become available is calculated.

$$\text{Hours saved}[area][year][i] = \frac{\text{Robotaxi Miles}[area][year][i]}{\text{Miles per hour}[i]}$$

**Maximum potential GDP increase**

With the new time available for the drivers, this time will definitely not be used in its entirety for work, but if it was, the potential extra GDP is a very interesting metric on the magnitude of the impact this technology would have. The only other data needed is the GDP (The World Bank, 2021) and GDP per hour worked (OECD, 2021; The Conference Board, 2018) for the regions.

$$\text{Extra GDP}[area][year][i] = \text{Hours saved}[area][year][i] \ast \text{GDP per hour}[area]$$

$$\text{Potential \% GDP increase}[area][year][i] = \frac{\text{Extra GDP}[area][year][i]}{\text{GDP}[area]}$$

## 5.3 Input data

The model needs some input data, conservative values have been chosen in order to portray a realistic view of the potential. All variables have four values for describing the normal probability distribution, minimum and maximum possible value, and “bear” and “bull” which correspond to the values one standard deviation to the left and right of the average.

Table 8: General inputs for the Monte-Carlo model

|  | Min | Bear | Bull | Max |
| --- | --- | --- | --- | --- |
| Price/Mile | 0.7 | 0.8 | 1.2 | 1.7 |
| Price/Mile Asia | 0.5 | 0.66 | 0.8 | 1.1 |
| Costs/Mile | 0.1 | 0.15 | 0.25 | 0.3 |
| Platform fee | 0.15 | 0.25 | 0.35 | 0.45 |
| Hours/day | 6 | 8 | 13 | 16 |
| Days/week | 4.5 | 5.6 | 6.5 | 7 |
| Miles/hour | 10 | 13 | 17 | 20 |
| % occupancy | 0.35 | 0.45 | 0.65 | 0.69 |
| Network Participation | 0.2 | 0.25 | 0.35 | 0.4 |
| Car Lifespan | 8.5 | 9 | 11.5 | 13 |

Table 9: Deployment date input for the Monte-Carlo model

|  | Min | Bear | Bull | Max |
| --- | --- | --- | --- | --- |
| USA | 01/09/2022 | 01/07/2023 | 01/10/2024 | 01/01/2029 |
| Canada | 01/03/2023 | 01/10/2023 | 01/12/2024 | 01/01/2029 |
| Europe | 01/08/2023 | 01/08/2024 | 01/12/2025 | 01/01/2030 |
| China | 01/03/2023 | 01/12/2023 | 01/02/2025 | 01/01/2030 |
| APAC excl China | 01/08/2023 | 01/05/2024 | 01/08/2025 | 01/01/2030 |

Table 10: Projected production growth input for the Monte-Carlo model

|  | Min | Bear | Bull | Max |
| --- | --- | --- | --- | --- |
| 2022 | 0.4 | 0.55 | 0.7 | 0.8 |
| 2023 | 0.39 | 0.5 | 0.66 | 0.75 |
| 2024 | 0.37 | 0.43 | 0.6 | 0.65 |
| 2025 | 0.35 | 0.4 | 0.55 | 0.62 |
| 2026 | 0.3 | 0.38 | 0.49 | 0.55 |
| 2027 | 0.18 | 0.25 | 0.4 | 0.4 |
| 2028 | 0.11 | 0.18 | 0.31 | 0.35 |
| 2029 | 0.07 | 0.12 | 0.17 | 0.22 |
| 2030 | 0.05 | 0.09 | 0.15 | 0.2 |
| 2031 | 0.04 | 0.08 | 0.13 | 0.17 |
| 2032 | 0.035 | 0.075 | 0.1 | 0.15 |
| 2033 | 0.03 | 0.07 | 0.09 | 0.13 |
| 2034 | 0.025 | 0.06 | 0.08 | 0.1 |
| 2035 | 0.02 | 0.05 | 0.07 | 0.09 |
| 2036 | 0.015 | 0.04 | 0.06 | 0.08 |
| 2037 | 0.01 | 0.03 | 0.05 | 0.07 |
| 2038 | 0.005 | 0.02 | 0.04 | 0.06 |
| 2039 | 0.005 | 0.01 | 0.03 | 0.05 |

Table 11: Production area distribution for the Monte-Carlo model

|  | Min | Bear | Bull | Max |
| --- | --- | --- | --- | --- |
| USA | 0.27 | 0.3 | 0.35 | 0.38 |
| Canada | 0.005 | 0.008 | 0.012 | 0.016 |
| Europe | 0.22 | 0.25 | 0.35 | 0.38 |
| China | 0.23 | 0.265 | 0.373 | 0.38 |
| APAC excl China | 0.01 | 0.03 | 0.065 | 0.072 |

The last input has no probability distribution because it is based on historical data that is publicly available. Only the production for Q4 2021 was estimated conservatively. Even though the total numbers are a metric released by Tesla, the distribution by region is provided by Troy Teslike (2021), an analyst with great track record in regard to Tesla production.

Table 12: Production history for the Monte-Carlo model

|  | USA | Canada | Europe | China | APAC excl China | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 2017 | 49367 | 3478 | 28279 | 14829 | 7228 | 103181 |
| 2018 | 189577 | 8862 | 29257 | 15029 | 2781 | 245506 |
| 2019 | 184130 | 18852 | 111119 | 41298 | 12257 | 367656 |
| 2020 | 204235 | 22624 | 98934 | 146813 | 27041 | 499647 |
| 2021 | 338029 | 32224 | 174260 | 263324 | 50163 | 858000 |

![Figure 11: Historic Tesla production by area](figures/fig-5-11.png)

## 5.4 Model output and discussion

Based on the input data and the calculations exposed previously, the following output has been obtained. The input data has a probability distribution, which means that the results have it too. This is the reason the graphs represent the average, bear, and bull scenario. The bear and bull scenarios calculated with the first and third quartile respectively.

### 5.4.1 Tesla’s production

![Figure 12: Projected Tesla's production](figures/fig-5-12.png)

As established previously, the growth in the next few years is quite strong, around the 50% that Tesla predicts for the coming years (Tesla, 2020), but then it heavily reduces. The global production in 2030 is around 15 million, three quarters of Tesla’s goal of 20 million (Tesla, 2021c). According to this simulation Tesla would become the largest car manufacturer in the world in 2028, since the biggest manufacturer right now is Toyota with over 10 million cars produced (International Organization of Motor Vehicle Manufacturers, 2018).

### 5.4.2 Discontinued cars

The discontinued cars take some years to start ramping up because it is based on the average car’s lifespan and the lowest are several years.

![Figure 13: Projected Tesla's discontinued cars](figures/fig-5-13.png)

### 5.4.3 Cumulative cars

Combining the two previous results the cumulative cars are obtained. This is the most relevant metric, because the available Tesla fleet is a key metric in the model.

![Figure 14: Projected Tesla's cumulative cars](figures/fig-5-14.png)

The adoption of the Robotaxi network relies heavily on this forecast because the moment the Robotaxi deployment occurs on the different areas, millions of cars will suddenly join the network, therefore, production is the main driver for this figure. According to the production estimates by Tesla and the expected growth after their guidance, the adoption once the technology is ready will grow instantly to the millions of users. Other arguments that support this bold statement are the economical and behavioural arguments given previously in this thesis about the adoption of autonomous ride-hailing as a new transportation system.

### 5.4.4 Robotaxi deployment date

Based on the input the temporal Robotaxi deployment date distribution by region is the following.

![Figure 15: Tesla Robotaxi deployment date simulations distribution by area](figures/fig-5-15.png)

### 5.4.5 Robotaxi miles per year

Making use of the cumulative cars metric and other inputs it is possible to calculate the most important output of the model, the total Robotaxi miles per year, this metric allows for the calculations of many other interesting and relevant results.

![Figure 16: Projected Tesla Robotaxi miles](figures/fig-5-16.png)

### 5.4.5 Robotaxi miles as percentage of VMT in the US

To assess the relevance of the simulated Robotaxi miles, it has been compared to the Vehicles Miles Travelled in the United States. Using the historical data (U.S. Department of Energy, 2021) and applying a simple ARIMA model the projected VMT per year can be used to have a more accurate perception of the potential impact. Most probably the VMT in the future will be higher because of the lower cost in transport that autonomous ride-hailing represents. Nevertheless, it is still a useful calculation for understanding the magnitude of the impact.

![Figure 17: ARIMA model for US VMT](figures/fig-5-17.png)

The result from this analysis it is that the Robotaxi network will have a significant effect on the industry because at the end of the next decade it may represent around 10% of all miles driven in the United States.

![Figure 18: Projected percentage of Robotaxi miles over forecasted VMT in the US](figures/fig-5-18.png)

### 5.4.6 Tesla’s revenue

In terms of economic impact, the most important output of the model is the expected revenue for Tesla. This result helps to understand the potential economic opportunity that autonomous ride-hailing represent and explains why so many companies are investing billions of dollars into self-driving technology. The investment required is dwarfed by the potential revenue opportunity in the future if the necessary scale is achieved.

![Figure 19: Projected revenue of Tesla Robotaxi Network](figures/fig-5-19.png)

Another important fact about this output is that most of the revenue will become profit, as the car owner pays for the hardware and Tesla only provides the software, which requires very little operational costs in comparison with the revenue. This is also highly conservative considering that Tesla will most probably run their own fleet of Tesla Robotaxis, this would require more initial capital investment into the cars, which would easily be recovered in a short period of time because of the recurring revenue from the service.

### 5.4.7 Car’s owner revenue

According to Tesla the total gross profit per car per year would be around $30.000 (Tesla, 2019b), most probably Tesla was given this metric not as an average for people in the network but for people with a certain time per day in the network and in densely populated areas. Therefore, the conservative result is reasonable.

![Figure 20: Projected distribution of average car's owners (not Asia) yearly revenue in the Robotaxi Network](figures/fig-5-20.png)

The Robotaxi service will have a lower price in China because of the lower salaries in the region and the more competitive environment in the ride-hailing industry.

![Figure 21: Projected distribution of average car's owners in Asia yearly revenue in the Robotaxi Network](figures/fig-5-21.png)

Another positive data point for the car owners is that the price of the cars that the network will operate will be lower than the current ones because Tesla will release in the near future an even cheaper car than the Model 3. This has been already confirmed by Elon Musk and the cost would be around $25.000 and being conservative the release date would be 2024 (Lambert, 2021).

### 5.4.8 CO2 saved

The environment is one of the biggest concerns of society right now, and the autonomous ridehailing may play a relevant role on this issue, because of the lower cost they will displace internal combustion engine cars, and therefore pollution on those miles. Obviously not all trips will substitute ICE trips but considering the market share of electric cars most will. On the other hand, the savings will be bigger than the calculated because the data for difference in CO2 emissions between internal combustion engine and electric cars used (Bieker, 2021) does not take into account the higher degree of utilization and lifespan that the Tesla Robotaxi cars will have or the evolution of the grid towards renewables. This result is relevant to understand the magnitude of the potential positive effects on the environment.

![Figure 22: Projected tons of CO2 saved by Robotaxi Network in Europe, USA, and China](figures/fig-5-22.png)

This data can now easily be compared with the current CO2 emissions (Ritchie & Roser, 2020) of the three regions in order to see the percentage that this savings may represent in the future in comparison with the present pollution.

![Figure 23: Projected percentage of emitted CO2 saved by Robotaxi Network in Europe, USA, and China](figures/fig-5-23.png)

### 5.4.9 Economic savings derived from health-related issues derived from pollution

It has been previously discussed in this master thesis that the pollution has health related costs in society, to be more specific, for every gallon of gasoline used in the U.S. there is an associated $1.15 in health damage costs, like heart attacks, lung cancer and societal damage related to climate change (Holmes-Gen & Barret, 2016). Combining this data point average miles per gallon in the US (United States Environmental Protection Agency, 2021) and the Robotaxi miles and the supposition that it is substituting internal combustion engine trips, the potential savings are obtained.

![Figure 24: Projected economic savings in health-related pollution by the Robotaxi Network in the US](figures/fig-5-24.png)

### 5.4.10 Cars displaced by Robotaxis

Making use of the total Robotaxi miles per year in combination with the average miles driven (U.S. Department of Transportation Federal Highway Administration, 2018) by cars in the United States it is possible to simulate the cars displaced. In the graph the current total registered car number has been included in order to appreciate the speed at which these cars will be displaced. Tesla cars not in the network will also displace other ICE cars but this is not analysed, as the focus is the Robotaxi network.

![Figure 25: Projected car displacement by the Robotaxi network in the US](figures/fig-5-25.png)

In the graph it can be observed that the cars displaced by each Robotaxi in the network is higher than one. According to this calculation in average each Tesla car which participates in the Robotaxi will displace approximately two cars. The potential for displacement per car could be significantly higher, the conservative inputs used should be taken into account.

![Figure 26: Projected Robotaxi displacement coefficient in the US](figures/fig-5-26.png)

### 5.4.10 Potential time savings

Self-driving technology will suddenly make available a lot of time for its users, the simulated time saved in years for the different regions is the following.

![Figure 27: Projected time savings by the Robotaxi network](figures/fig-5-27.png)

### 5.4.11 Maximum potential GDP increase

This time will mostly be used for entertainment most probably, but it nevertheless interesting to see what potential this paradigm change would have if this time was used for productivity purposes. The hypothetical potential increase in GDP (comparing with 2020 data) because of the Robotaxi network would be:

![Figure 28: Projected potential extra GDP by Robotaxi network by area](figures/fig-5-28.png)
