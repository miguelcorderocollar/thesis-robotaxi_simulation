---
title: "Appendix"
chapter: null
slug: appendix
sourcePages: "105-118"
---

# Appendix

## Appendix A

### California DMV disengagement Report

#### 2019

| Company | Miles | Diseng. | Miles / Diseng. | Company | Miles | Diseng. | Miles / Diseng. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Waymo | 1,454,137 | 110 | 13,219.40 | SF Motors / Seres | 3,493 | 140 | 24.9 |
| CRUISE | 831,040 | 68 | 12,221.20 | Ambarella | 3,161.00 | 52 | 60.8 |
| Pony.ai | 174,845 | 27 | 6,475.80 | Gatik AI | 2,553.00 | 24 | 106.4 |
| Baidu | 108,300 | 6 | 18,050.00 | Nullmax | 2,430 | 70 | 34.7 |
| Nuro | 68,762 | 34 | 2,022.40 | Nissan | 2,277 | 47 | 48.5 |
| Zoox | 67,015 | 42 | 1,595.60 | SAIC | 2,230 | 40 | 55.7 |
| Lyft | 42,931 | 1667 | 25.8 | Qualcomm | 2,164 | 37 | 58.5 |
| AutoX | 32,054 | 3 | 10,684.70 | PlusAI | 1,880 | 2 | 940 |
| Mercedes Benz | 14,238 | 2054 | 6.9 | Toyota | 1,817 | 2947 | 0.6 |
| Aurora | 13,429 | 141 | 95.2 | Intel | 1,295.00 | 165 | 7.8 |
| DiDi | 12,279.40 | 8 | 1,534.90 | Phantom AI | 1,125 | 43 | 26.2 |
| Apple | 7,544 | 64 | 117.9 | Udelv | 707 | 444 | 1.6 |
| NVIDIA | 7,218 | 655 | 11 | Apex.Ai | 448.3 | 63 | 7.1 |
| Aimotive | 6,056 | 26 | 232.9 | Valeo | 100 | 92 | 1.1 |
| WeRide | 5,917 | 39 | 151.7 | Box Bot | 38.5 | 109 | 0.4 |
| ThorDrive | 5,089.00 | 27 | 188.5 | Telenav | 22 | 3 | 7.3 |
| Drive.ai | 3,974 | 75 | 53 | BMW | 21 | 8 | 2.7 |
|  |  |  |  | RIDECELL | 8.7 | 6 | 1.4 |

#### 2020

| Company | Miles | Diseng. | Miles / Diseng. | Company | Miles | Diseng. | Miles / Diseng. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cruise | 770,049 | 27 | 28,520.34 | QCraft | 7,582 | 16 | 473.88 |
| Waymo | 628,839 | 21 | 29,944.69 | NVIDIA | 3,033 | 125 | 24.26 |
| Pony.AI | 225,496 | 21 | 10,737.90 | Aimotive | 2,987 | 113 | 26.43 |
| Zoox | 102,521 | 63 | 1,627.32 | Toyota | 2,875 | 1,215 | 2.37 |
| Nuro | 55,370 | 11 | 5,033.62 | Gatik.AI | 2,352 | 11 | 213.82 |
| AutoX | 40,734 | 2 | 20,367.00 | Qualcomm | 1,727 | 90 | 19.19 |
| Lyft | 32,731 | 123 | 266.11 | SF Motors | 875 | 61 | 14.34 |
| Mercedes | 29,984 | 1,167 | 25.69 | EasyMile | 424 | 128 | 3.31 |
| Argo.AI | 21,037 | 2 | 10,518.59 | Nissan | 395 | 4 | 98.63 |
| Apple | 18,805 | 130 | 144.66 | Ridecell | 148 | 189 | 0.78 |
| WeRide | 13,014 | 2 | 6,507.00 | BMW | 122 | 3 | 40.67 |
| Aurora | 12,208 | 37 | 329.93 | Udelv | 66 | 49 | 1.35 |
| DiDi | 10,401 | 2 | 5,200.75 | Valeo | 49 | 99 | 0.49 |
| Deeproute.AI | 10,018 | 3 | 3,339.33 | Atlas R. | 47 | 10 | 4.74 |
|  |  |  |  | Telenav | 4 | 2 | 2 |

## Appendix B

### Monte-Carlo Simulation Code

#### Libraries

```python
#Data manipulation
import numpy as np
import pandas as pd
import math
import scipy.stats as stats
from datetime import timedelta
from datetime import datetime
#Data visualization
import matplotlib.pyplot as plt
%matplotlib inline
from tabulate import tabulate
import seaborn as sns
from matplotlib.ticker import MaxNLocator
# ARIMA forecast
from statsmodels.tsa.stattools import adfuller
from statsmodels.tsa.seasonal import seasonal_decompose
from statsmodels.tsa.arima_model import ARIMA
from pandas.plotting import register_matplotlib_converters
register_matplotlib_converters()
```

#### General Settings

```python
years_to_simulate=2039
years=list(range(2022, years_to_simulate+1))
simulations=5000
simulation_list = list(range(0, simulations))
```

#### Graphs style defaults

```python
sns.set_style('darkgrid')
sns.color_palette('pastel')
plt.rc('axes', titlesize=18)
plt.rc('axes', labelsize=14)
plt.rc('xtick', labelsize=13)
plt.rc('ytick', labelsize=13)
plt.rc('legend', fontsize=13)
plt.rc('font', size=13)
```

#### Functions

```python
# This function returns the random simulations based on the normal probability distribution given
def simulate_norm_dist (mini,bear,bull,maxi):
    mu = (bear+bull)/2
    sigma = bull-mu
    list_return = stats.truncnorm(
    (mini - mu) / sigma, (maxi - mu) / sigma, loc=mu, scale=sigma)
    x=list_return.rvs(simulations)
    return(x)

# Given a row with a distribution returns the simulations
def simulate_normal_dist_row(row):
    return simulate_norm_dist(row['Min'],row['Bear'],row['Bull'],row['Max'])

# This function returns the simulation of Robotaxi Deployment date
def get_sims_robo_deployment(table):


    areas=table.index
    robo_deployment_simulations=[]
    for area in areas:
        sim_result=simulate_norm_dist(table['Min'][area],table['Bear'][area],table['Bull'][area],table
['Max'][area])
        robo_deployment_simulations.append(sim_result)
    robo_deployment_simulations_df = pd.DataFrame(robo_deployment_simulations, index=table.index).T
    return robo_deployment_simulations_df

#This function transforms a dataframe from datetime to timestamp
def datetime_to_timestamp(table):
    table_timestamp=pd.DataFrame(index=table.index, columns=table.columns)
    for row in table.index:
        for column in table.columns:
            table_timestamp[column][row]=datetime.timestamp(table[column][row])
    return table_timestamp

#This function transforms a dataframe from timestamp to datetime
def timestamp_to_datetime(table):
    table_datetime=pd.DataFrame(index=table.index, columns=table.columns)
    for row in table.index:
        for column in table.columns:
            table_datetime[column][row]=datetime.fromtimestamp(table[column][row])
    return table_datetime

#This function creates the simulation of future production growth for a region
def get_years_regions_future_production(row):
    years_simulations=pd.DataFrame()
    for year in years:
        sim_result=simulate_norm_dist(row['Min'],row['Bear'],row['Bull'],row['Max'])
        years_simulations[year]=sim_result
    return years_simulations

#This function standarises the simulation percentages so they add up to 100%
def get_standarise_percentages(dictionary):
    for year in years:
        for i in simulation_list:
            total_sum=0
            for area in dictionary.keys():
                total_sum+=dictionary[area][year][i]
            for area in dictionary.keys():
                dictionary[area][year][i]=dictionary[area][year][i]/total_sum
    return dictionary

#Percentage of Robotaxi network availability per year per region
def get_all_percentage_years_robo (dates_by_area):
    result = {}
    years_percentage_list=[]
    for area in dates_by_area.columns:
        result_temp = pd.DataFrame(columns=years, index = simulation_list)
        for i in simulation_list:
            initial_year=dates_by_area[area][i].year
            years_to_change = [year_no_robo for year_no_robo in years if year_no_robo <= initial_year]
            for year in years_to_change:
                if year == initial_year:
                    result_temp[year][i] = get_percentage_year_left(dates_by_area[area][i])
                else:
                    result_temp[year][i]=0
        result_temp.fillna(1, inplace=True)
        result[area]=result_temp
    return result

#Get expected revenue by Tesla based on Robotaxi miles and price
def get_revenue_tesla_per_region(gen_inp, robo_miles):
    ppm = gen_inp['Price/Mile']
    ppma = gen_inp['Price/Mile Asia']
    pf = gen_inp['Platform fee']


    result = {}
    for area in robo_miles:
        if area == 'China' or area == 'APAC excl China':
            ppm_aux = ppma
        else:
            ppm_aux = ppm
        result_area = pd.DataFrame(index = simulation_list,columns=years)
        for i in simulation_list:
            for year in years:
                result_area[year][i]= ppm_aux[i]*robo_miles[area][year][i]*pf[i]
        result[area]=result_area
    return result

#Return percentage of availability of the robotaxi network based on deployment date
def get_percentage_years_robo (date):
    years_percentage_list=[]
    initial_year=date.year
    for year in years:
        if year > initial_year:
            years_percentage_list.append(1)
        elif year == initial_year:
            years_percentage_list.append(get_percentage_year_left(date))
        else:
            years_percentage_list.append(0)
    return pd.DataFrame(years_percentage_list, index = years)

#Return percentage of a year left based on a date
def get_percentage_year_left (date):
    return (365-date.timetuple().tm_yday)/365

#Returns the average for dataframe by years
def get_average_per_year(dataframe):
    result = pd.DataFrame(columns=['average'], index = years )
    for year in years:
        result.loc[year]=dataframe[year].mean()
    return result

#Returns the quantile of a series
def get_quantile_per_year(dataframe, q):
    result = pd.DataFrame(columns=['Q'], index = years )
    for year in years:
        result.loc[year]=dataframe[year].quantile(q)
    return result

#Given the dictionary with the areas you get the global dataframe
def get_global_from_areas(data):
    result = pd.DataFrame(0,columns=years, index = simulation_list)
    for area in data:
        result+=data[area]
    return result
#Plot areas avg, bear, bull
def plot_area_series(data,legend,magnitude=0):
    fig, axes = plt.subplots(figsize=(19,8), nrows=1, ncols=3)
    if magnitude==6:
        magnitude_label='in millions'
    elif magnitude==9:
        magnitude_label='in billions'
    elif magnitude==12:
        magnitude_label='in trillions'
    else:
        magnitude_label=''
        magnitude=0
    magnitude=pow(10,magnitude)
    i=0
    for graph in axes:
        graph.set_xlabel('Years')
        graph.set_ylabel(magnitude_label)


        if i==0:
            graph.set_title(legend + "\nAverage case")
            for area in data:
                graph.plot(get_average_per_year(data[area])/magnitude,label=area, marker='o', markersi
ze=2)
        elif i==1:
            graph.set_title(legend + "\nBull case")
            for area in data:
                graph.plot(get_quantile_per_year(data[area]/magnitude,0.75),label=area, marker='o', ma
rkersize=2)
        else:
            graph.set_title(legend + "\nBear case")
            for area in data:
                graph.plot(get_quantile_per_year(data[area]/magnitude,0.25),label=area, marker='o', ma
rkersize=2)
        graph.legend(loc=2)
        i+=1
        graph.xaxis.set_major_locator(MaxNLocator(integer=True))
    return

#Plot global avg, bear, bull together
def plot_global_series(data,legend,magnitude=0):
    if magnitude==6:
        magnitude_label='in millions'
    elif magnitude==9:
        magnitude_label='in billions'
    elif magnitude==12:
        magnitude_label='in trillions'
    else:
        magnitude_label=''
        magnitude=0
    magnitude=pow(10,magnitude)
    fig, axes = plt.subplots(figsize=(19,8))
    axes.set_xlabel('Years')
    axes.set_ylabel(magnitude_label)
    axes.set_title(legend)
    axes.plot(get_quantile_per_year(data,0.75)/magnitude, marker='o', markersize=3,label='Bull',color=
'#e67070')
    axes.plot(get_average_per_year(data)/magnitude, marker='o', markersize=3,label='Average',color='#c
c0000')
    axes.plot(get_quantile_per_year(data,0.25)/magnitude, marker='o', markersize=3,label='Bear',color=
'#e67070')

    sup=(pd.DataFrame(get_quantile_per_year(data,0.75)['Q'].tolist())/magnitude)[0].tolist()
    bot=(pd.DataFrame(get_quantile_per_year(data,0.25)['Q'].tolist())/magnitude)[0].tolist()
    axes.fill_between(years,sup, bot,color='#e67070', alpha=.1)
    axes.xaxis.set_major_locator(MaxNLocator(integer=True))
    axes.legend(loc=2)
    plt.xticks(years)
    return

#Plot just three areas and their avg, bear, bull together
def plot_3_areas(data,legend,magnitude=0):
    areas=list(data.keys())
    if magnitude==6:
        magnitude_label='in millions'
    elif magnitude==9:
        magnitude_label='in billions'
    elif magnitude==12:
        magnitude_label='in trillions'
    else:
        magnitude_label=''
        magnitude=0
    magnitude=pow(10,magnitude)
    fig, axes = plt.subplots(figsize=(19,8), nrows=1, ncols=3)
    i=0
    for graph in axes:


         graph.set_xlabel('Years')
         graph.set_ylabel(magnitude_label)
         graph.set_title(legend+ '\n' + areas[i])
         graph.plot(get_quantile_per_year(data[areas[i]],0.75)/magnitude, marker='o', markersize=2,labe
l='Bull',color='#e67070')
         graph.plot(get_average_per_year(data[areas[i]])/magnitude, marker='o', markersize=2,label='Ave
rage',color='#cc0000')
         graph.plot(get_quantile_per_year(data[areas[i]],0.25)/magnitude, marker='o', markersize=2,labe
l='Bear',color='#e67070')
         graph.legend(loc=2)
         sup=(pd.DataFrame(get_quantile_per_year(data[areas[i]],0.75)['Q'].tolist())/magnitude)[0].toli
st()
         bot=(pd.DataFrame(get_quantile_per_year(data[areas[i]],0.25)['Q'].tolist())/magnitude)[0].toli
st()
         graph.fill_between(years,sup, bot,color='#e67070', alpha=.1)
         graph.xaxis.set_major_locator(MaxNLocator(integer=True))
         i+=1
     return

# Plot Graph based on percentages
def plot_percentage_graph (data,title):
    percetage_avg=get_average_per_year(data)
    percetage_bear=get_quantile_per_year(data,0.25)
    percetage_bull=get_quantile_per_year(data,0.75)
    percetage_bull_bear_diff=percetage_bull['Q']*100-percetage_bear['Q']*100
    fig, axes = plt.subplots(figsize=(16,6))
    axes.set_xlabel('Years')
    axes.set_ylabel('%')
    axes.set_title(title)
    axes.bar(percetage_avg.index,percetage_avg['average']*100,color='#cc0000',yerr=percetage_bull_bear
_diff, capsize=5)
    axes.xaxis.set_major_locator(MaxNLocator(integer=True))
    plt.xticks(years)
```

#### General Inputs

```python
general_inputs=pd.read_csv('./Data/general_inputs.csv', index_col = 0)
general_inputs_sims = pd.DataFrame()

for item in general_inputs.index:
    general_inputs_sims[item]=simulate_normal_dist_row(general_inputs.loc[item])

general_inputs_sims['Miles/car']= 52*general_inputs_sims['Days/week']*general_inputs_sims['Hours/day']
*general_inputs_sims['Miles/hour']*general_inputs_sims['% ocupacy']
```

#### Production History

```python
#Global Historic
glob_del_hist=pd.read_csv('./Data/tesla_production_history.csv', index_col = 0)
glob_del_hist.loc['Total']= glob_del_hist.sum(axis=0)
glob_del_hist_wo_total=glob_del_hist[:-1]
glob_del_hist_graph=glob_del_hist_wo_total.drop(columns=['Total'])

# Plot production history
fig, ax = plt.subplots(figsize=(16,10))

prev_aux=glob_del_hist_graph['USA']*0
for area in glob_del_hist_graph:
    ax.bar(list(glob_del_hist_graph.index), glob_del_hist_graph[area], label=area,bottom=prev_aux)
    prev_aux+=glob_del_hist_graph[area]
ax.set_xlabel('Years')
ax.set_ylabel('Production')


ax.set_title("Tesla's production by area")
ax.legend()
plt.show()
```

#### Production distribution

```python
#Percentage’s future
percent_region_future = pd.read_csv('./Data/production_area_distribution.csv', index_col = 0)

percent_region_future_sims={}
for area in percent_region_future.index:
    percent_region_future_sims[area]=get_years_regions_future_production(percent_region_future.loc[are
a])

percent_region_future_sims = get_standarise_percentages(percent_region_future_sims)


Production, Discontinued and Cumulative cars
#Starting point
start_by_area_2021 = glob_del_hist.loc['Total'][:-1]

#Production 2021
production_2021_pred = glob_del_hist['Total'][2021]

#Projected growth input data
proj_prod_input=pd.read_csv('./Data/projected_production_growth.csv', index_col = 0)

# Get growth percentage
proj_prod_input
growth_percentage = pd.DataFrame(columns=years, index = simulation_list)
for year in years:
    growth_percentage[year]=simulate_norm_dist(proj_prod_input['Min'][year],proj_prod_input['Bear'][ye
ar],proj_prod_input['Bull'][year],proj_prod_input['Max'][year])

#Simulations of lifespan
discontinued_sims = general_inputs_sims['Car Lifespan']

#Get discontinued cars by region
def get_discontinued_by_calculation (area,year,i,ls,ls_dec):
    result = 0
    if (year - ls) in glob_del_hist :
        result += glob_del_hist[area][year - ls]*(1-ls_dec)
    elif (year - ls) in temp_result_prod:
        result += temp_result_prod[year - ls][i]*(1-ls_dec)
    if (year - ls-1) in glob_del_hist :
        result += glob_del_hist[area][year - ls-1]*ls_dec
    elif (year - ls-1) in temp_result_prod:
        result += temp_result_prod[year - ls-1][i]*ls_dec
    return result

# Get cumulative cars per area
cum_cars_by_area = {}
prod_cars_by_area = {}
prod_disc_by_area = {}
for area in start_by_area_2021.index:
    temp_result_cum = pd.DataFrame(columns=years, index = simulation_list)
    temp_result_prod = pd.DataFrame(columns=years, index = simulation_list)
    temp_result_disc = pd.DataFrame(columns=years, index = simulation_list)
    for i in simulation_list:
        lifespan_sim = math.floor(discontinued_sims[i])
        decimal_lifespan_sim = discontinued_sims[i] % 1
        for year in years:
            if year == 2022:
                temp_result_prod[year][i] = production_2021_pred*(1+growth_percentage[year][i])*percen
t_region_future_sims[area][year][i]



                temp_result_disc[year][i] = get_discontinued_by_calculation(area,year,i,lifespan_sim,d
ecimal_lifespan_sim)
                temp_result_cum[year][i] = start_by_area_2021[area] + temp_result_prod[year][i]
            else:
                temp_result_prod[year][i] = temp_result_prod[year - 1][i]/percent_region_future_sims[a
rea][year-1][i]*(1+growth_percentage[year][i])*percent_region_future_sims[area][year][i]
                temp_result_disc[year][i] = get_discontinued_by_calculation(area,year,i,lifespan_sim,d
ecimal_lifespan_sim)
                temp_result_cum[year][i] = temp_result_cum[year - 1][i] + temp_result_prod[year][i] -
temp_result_disc[year][i]
    prod_cars_by_area[area] = temp_result_prod
    prod_disc_by_area[area] = temp_result_disc
    cum_cars_by_area[area] = temp_result_cum

#Plot results
plot_area_series(prod_cars_by_area,"Production cars",6)
plot_area_series(prod_disc_by_area,"Discontinued cars",6)
plot_area_series(cum_cars_by_area,"Cumulatitive cars",6)

cum_cars= get_global_from_areas(cum_cars_by_area)
prod_cars= get_global_from_areas(prod_cars_by_area)
prod_disc= get_global_from_areas(prod_disc_by_area)

plot_global_series(prod_cars,"Global Production cars",6)
plot_global_series(prod_disc,"Global Discontinued cars",6)
plot_global_series(cum_cars,"Global Cumulative cars",6)
```

#### Robotaxi Deployment date

```python
robotaxi_deployment_input=pd.read_csv('./Data/robotaxi_deployment_date.csv', index_col = 0, parse_date
s=['Min','Bear','Bull','Max'])

robotaxi_deployment_input_timestamp=datetime_to_timestamp(robotaxi_deployment_input)
sims_robo_deployment = get_sims_robo_deployment(robotaxi_deployment_input_timestamp)
sims_robo_deployment_datetime=timestamp_to_datetime(sims_robo_deployment)

#Plot results
fig, axes = plt.subplots(figsize=(16,16), nrows=5, ncols=1)
fig.tight_layout(pad=5.0)
i=0
for area in sims_robo_deployment_datetime:
     axes[i].hist(sims_robo_deployment_datetime[area],bins=100,density=True, stacked=True, color='#cc00
00')
     axes[i].set_xlabel('Years')
     axes[i].set_title(area)
     i+=1
```

#### Robotaxi driven miles

```python
#Get the percentage of Robotaxi per year to accurately calculate
percentage_years_robo = get_all_percentage_years_robo(sims_robo_deployment_datetime)
robotaxi_miles_per_region = {}
percentage_years_robo
sims_robo_deployment_datetime

for area in cum_cars_by_area:
    aux = pd.DataFrame(columns=years, index = simulation_list)
    for i in simulation_list:
        for year in cum_cars_by_area[area]:
            aux[year][i] = cum_cars_by_area[area][year][i] * general_inputs_sims['Miles/car'][i] * gen
eral_inputs_sims['Network Participation'][i]*percentage_years_robo[area][year][i]
    robotaxi_miles_per_region[area]=aux
robotaxi_miles_per_region

#Global robotaxi miles
robotaxi_miles= get_global_from_areas(robotaxi_miles_per_region)


plot_area_series(robotaxi_miles_per_region,"Robotaxi Miles",12)
plot_global_series(robotaxi_miles,"Global Robotaxi Miles",12)

#Simulation trend for VMT
vmt_history=pd.read_csv('./Data/VMT_US.csv',parse_dates=['DATE'],index_col = ['DATE'],dayfirst=True)

#ARIMA model

vmt_history_log = np.log(vmt_history)

vmt_model = ARIMA(vmt_history_log, order=(1,1,1))
vmt_model_fit = vmt_model.fit(disp=-1)

predictions_ARIMA_diff = pd.Series(vmt_model_fit.fittedvalues, copy=True)
predictions_ARIMA_diff_cumsum = predictions_ARIMA_diff.cumsum()
predictions_ARIMA_log = pd.Series(vmt_history_log['VMT'].iloc[0], index=vmt_history_log.index)
predictions_ARIMA_log = predictions_ARIMA_log.add(predictions_ARIMA_diff_cumsum, fill_value=0)
predictions_ARIMA = np.exp(predictions_ARIMA_log)
plt.plot(vmt_history, color= 'r',label='Historical VMT')
plt.plot(predictions_ARIMA, color = 'g',label='ARIMA Model')
plt.legend()
vmt_months_sim=12*(years_to_simulate-2019)

vmt_model_fit.plot_predict(1,588+vmt_months_sim)
vmt_forecast=vmt_model_fit.forecast(steps=vmt_months_sim, exog=None, alpha=0.05)

residuals = pd.DataFrame(vmt_model_fit.resid)
fig, ax = plt.subplots(1,2)
residuals.plot(title="Residuals", ax=ax[0])
residuals.plot(kind='kde', title='Density', ax=ax[1])
plt.show()

result_list=[]
for i in range(2020,years_to_simulate+1):
    for j in range(1,13):
        result_list.append('1/'+str(j)+'/'+str(i))
vmt_forecast_dates=pd.to_datetime(result_list,dayfirst=True)
vmt_predicted=pd.DataFrame(columns=['DATE','VMT'])
vmt_predicted['DATE']=vmt_forecast_dates
vmt_predicted['VMT']=np.exp(vmt_forecast[0])
vmt_predicted=vmt_predicted.set_index('DATE')

vmt_history_predicted=vmt_history.append(vmt_predicted)

plt.plot(vmt_history.index,vmt_history['VMT'],color='#cc0000',label='Historical VMT')
plt.plot(vmt_predicted.index,vmt_predicted['VMT'],color='#e67070',label='ARIMA prediction')
plt.legend()


# Percentage of Vehicle Miles Travelled USA (01/02/2020 3271512)
VMT_MA= vmt_predicted.rolling(12, min_periods=1).mean()

us_percetage_vmt=pd.DataFrame(columns=years, index = simulation_list)
for year in years:
    us_percetage_vmt[year]=robotaxi_miles_per_region['USA'][year]/VMT_MA['VMT'][str(year)+'-06-
01']/1000000

plot_percentage_graph(us_percetage_vmt,'% of Robotaxi miles over forecasted VMT in the US')
```

#### Tesla Revenue

```python
revenue_tesla_per_region = get_revenue_tesla_per_region(general_inputs_sims, robotaxi_miles_per_region
)
revenue_tesla_global = get_global_from_areas(revenue_tesla_per_region)

plot_area_series(revenue_tesla_per_region,"Revenue Tesla",9)
plot_global_series(revenue_tesla_global,"Global Revenue Tesla",9)
```

#### Car owner’s revenue

```python
car_owner_revenue = (general_inputs_sims['Price/Mile'] * (1-
general_inputs_sims['Platform fee']) - general_inputs_sims['Costs/Mile']) * general_inputs_sims['Miles
/car']

car_owner_revenue_avg=car_owner_revenue.mean()
car_owner_revenue_bear=car_owner_revenue.quantile(0.25)
car_owner_revenue_bull=car_owner_revenue.quantile(0.75)

fig, axes = plt.subplots(figsize=(16,6))
axes.hist(car_owner_revenue, bins=100, density=True, stacked=True, color='#cc0000')
#Average
axes.axvline(car_owner_revenue_avg, color='#a4c4ec', linestyle='dashed', linewidth=2)
min_ylim, max_ylim = plt.ylim()
plt.text(car_owner_revenue_avg*1.02, max_ylim*0.9, 'Mean\n ${:.2f}'.format(car_owner_revenue_avg))
#Bear
axes.axvline(car_owner_revenue_bear, color='#a4c4ec', linestyle='dashed', linewidth=2)
min_ylim, max_ylim = plt.ylim()
plt.text(car_owner_revenue_bear*0.71, max_ylim*0.9, 'Bear\n ${:.2f}'.format(car_owner_revenue_bear))
#Bull
axes.axvline(car_owner_revenue_bull, color='#a4c4ec', linestyle='dashed', linewidth=2)
min_ylim, max_ylim = plt.ylim()
plt.text(car_owner_revenue_bull*1.02, max_ylim*0.9, 'Bull\n ${:.2f}'.format(car_owner_revenue_bull))

axes.set_title("Tesla car's owner revenue (not Asia)")
axes.set_xlabel('Dollars ($)')


CO2 saved
g_co2_mile_2021=pd.DataFrame([[395.721596,133.897421],[410.141318,165.730245],[419.137551,265.413012]]
, index=['Europe','USA','China'], columns=['ICE','EV'])

tons_co2_saved = {}
for area in g_co2_mile_2021.index:
    temp_result = pd.DataFrame(columns=years, index = simulation_list)
    for year in years:
        for i in simulation_list:
            temp_result[year][i]=robotaxi_miles_per_region[area][year][i] * (g_co2_mile_2021['ICE'][ar
ea]-g_co2_mile_2021['EV'][area]) / 1000000
    tons_co2_saved[area]=temp_result
plot_3_areas(tons_co2_saved,"Tons of CO2 saved",6)

# Percentage of CO2 saved compared to CO2 produced by region
tons_co2_produced = pd.DataFrame([4712770573,4946034489,10667887453],index=['USA','Europe','China'], c
olumns=['CO2 Tons/year']).T
percentage_tons_co2_saved_per_region = {}
for area in g_co2_mile_2021.index:
    temp_result=pd.DataFrame(columns=years, index = simulation_list)
    for year in years:
        for i in simulation_list:
            temp_result[year][i]=tons_co2_saved[area][year][i]/tons_co2_produced[area][0]
    percentage_tons_co2_saved_per_region[area]=temp_result

for area in percentage_tons_co2_saved_per_region:
    plot_percentage_graph(percentage_tons_co2_saved_per_region[area],'% of CO2 emissions (2021) saved
by Robotaxi in '+area)
```

#### Savings in pollution

```python
#Pollution in
cities is a known issue,   very difficult to quantify, but accordingly to the American Lung Association


ALA_cost_gallon = 1.15
usa_mpg = 25.4

savings_pollution_ALA = robotaxi_miles_per_region['USA'] * ALA_cost_gallon / usa_mpg * (g_co2_mile_202
1['ICE']['USA'] - g_co2_mile_2021['EV']['USA']) / g_co2_mile_2021['ICE']['USA']


plot_global_series(savings_pollution_ALA,"Dollar savings in Health related Pollution",9)
```

#### Displaced cars

```python
cars_usa=282.8E6
avg_miles_car=13476

cars_displaced = robotaxi_miles_per_region['USA']/avg_miles_car

s_negative = pd.DataFrame(cars_usa,index = simulation_list,columns=years)
for i in simulation_list:
    hours_day=general_inputs_sims['Hours/day'][i]
    for year in years:
        s_negative[year][i]-=cars_displaced[year][i]

s_tesla_cars = cum_cars_by_area['USA']
s_robo_cars = pd.DataFrame(index = simulation_list,columns=years)
for i in simulation_list:
    s_robo_cars.loc[i] = cum_cars_by_area['USA'].loc[i] * general_inputs_sims['Network Participation']
[i]

fig_1 = plt.figure(figsize=(19,8),dpi=100)
axes_1 = fig_1.add_axes([0,0,1,1])
displaced_curves=[s_negative,s_tesla_cars,s_robo_cars,cars_displaced]
displaced_color=['#ADD8E6','#e67070','#fed8b1','#B3E6B5']
displaced_color_main=['#1f77b4','#cc0000','#ff7f0e','#2ca02c']
displaced_legend=['Cars not displaced','Tesla Cars','Robotaxies in the Network','Cars displaced by Rob
otaxies']

i=0
for curve in displaced_curves:
    axes_1.plot(get_average_per_year(displaced_curves[i]),label=displaced_legend[i], marker='o',color=
displaced_color_main[i] ,markersize=2)
    axes_1.plot(get_quantile_per_year(displaced_curves[i],0.25),color=displaced_color[i], marker='o',
markersize=2)
    axes_1.plot(get_quantile_per_year(displaced_curves[i],0.75),color=displaced_color[i], marker='o',
markersize=2)
    sup=(pd.DataFrame(get_quantile_per_year(displaced_curves[i],0.75)['Q'].tolist()))[0].tolist()
    bot=(pd.DataFrame(get_quantile_per_year(displaced_curves[i],0.25)['Q'].tolist()))[0].tolist()
    axes_1.fill_between(years,sup, bot,color=displaced_color[i], alpha=.35)
    i+=1

axes_1.legend(loc=2)
axes_1.set_title('Cars displacement by Robotaxi in the US')
plt.xticks(years)

#Displacement capability, all years have the same
displacement_coefficient_all = cars_displaced/s_robo_cars
displacement_coefficient=displacement_coefficient_all[2030]
displacement_coefficient_avg=displacement_coefficient.mean()
displacement_coefficient_bear=displacement_coefficient.quantile(0.25)
displacement_coefficient_bull=displacement_coefficient.quantile(0.75)

fig, axes = plt.subplots(figsize=(16,6))
axes.hist(displacement_coefficient, bins=100, density=True, stacked=True, color='#cc0000')
#Average
axes.axvline(displacement_coefficient_avg, color='#a4c4ec', linestyle='dashed', linewidth=2)
min_ylim, max_ylim = plt.ylim()
plt.text(displacement_coefficient_avg*1.02, max_ylim*0.9, 'Mean\n {:.2f}'.format(displacement_coeffici
ent_avg))
#Bear
axes.axvline(displacement_coefficient_bear, color='#a4c4ec', linestyle='dashed', linewidth=2)
min_ylim, max_ylim = plt.ylim()
plt.text(displacement_coefficient_bear*0.8, max_ylim*0.9, 'Bear\n {:.2f}'.format(displacement_coeffici
ent_bear))
#Bull
axes.axvline(displacement_coefficient_bull, color='#a4c4ec', linestyle='dashed', linewidth=2)
min_ylim, max_ylim = plt.ylim()
plt.text(displacement_coefficient_bull*1.02, max_ylim*0.9, 'Bull\n {:.2f}'.format(displacement_coeffic
ient_bull))

axes.set_title("Tesla Robotaxi Displacement coefficient in the US")
```

#### Time freed

```python
hours_saved_per_region =   {}
hours_in_year = 8760

for area in robotaxi_miles_per_region.keys():
    temp_hours_saved_per_region = pd.DataFrame(index = simulation_list,columns=years)
    for i in simulation_list:
        for year in years:
            temp_hours_saved_per_region[year][i] = robotaxi_miles_per_region[area][year][i] / general_
inputs_sims['Miles/hour'][i]
    hours_saved_per_region[area]=temp_hours_saved_per_region

years_saved_per_region = {}
for area in hours_saved_per_region:
    years_saved_per_region[area]=hours_saved_per_region[area]/hours_in_year

years_saved_global=get_global_from_areas(years_saved_per_region)

plot_area_series(years_saved_per_region,"Time saved in years",6)
plot_global_series(years_saved_global,"Time saved in years",6)

#Maximum potential extra GDP percentage
gdp_per_hour_work = pd.DataFrame([74.19,54.25,15,56.61],index=['USA','Europe','China','Canada'], colum
ns=['Productivity']).T
gdp_per_area = pd.DataFrame([20936600*1000000,15276468.99*1000000,14722730.70*1000000,1644037.29*10000
00],index=['USA','Europe','China','Canada'], columns=['GDP']).T

extra_gdp={}
percentage_extra_gdp={}
for area in gdp_per_hour_work:
    extra_gdp[area]=hours_saved_per_region[area]*gdp_per_hour_work[area]['Productivity']
    percentage_extra_gdp[area] = extra_gdp[area]/gdp_per_area[area]['GDP']
    plot_percentage_graph(percentage_extra_gdp[area],'% of potential extra GDP '+area)
```
