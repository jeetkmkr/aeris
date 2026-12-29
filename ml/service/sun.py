"""NOAA fractional-year solar position. Angles clockwise from true north.
https://gml.noaa.gov/grad/solcalc/solareqns.PDF
"""
from calendar import isleap
from math import sin, cos, asin, atan2, pi, degrees, radians, isfinite


def project_window(at, row, facing):
    if type(facing) not in (float, int) or not isfinite(facing) or not 0 <= facing < 360:
        raise ValueError("Invalid window azimuth")
    hour = at.hour + at.minute/60 + at.second/3600
    g = 2*pi/(365+isleap(at.year))*(at.timetuple().tm_yday-1+(hour-12)/24)
    eq = 229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))
    dec = (.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)
           +.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g))
    ha = radians(hour*15 + eq/4 + row["site"]["lon"] - 180)
    lat = radians(row["site"]["lat"])
    east = -cos(dec)*sin(ha)
    north = cos(lat)*sin(dec)-sin(lat)*cos(dec)*cos(ha)
    up = sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(ha)
    az = degrees(atan2(east,north)) % 360
    normal = east*sin(radians(facing))+north*cos(radians(facing))
    # ERA5 hourly horizontal fluxes. Bound low-sun inversion and use an
    # isotropic sky with ground albedo 0.2 for a vertical window.
    global_flux = row["solar_W_m2"] if up > 0 else 0
    direct = min(global_flux,row["direct_W_m2"])
    beam = min(1000, direct/max(.1,up))*max(0,normal)
    diffuse = .5*(global_flux-direct)+.1*global_flux
    return dict(altitude=degrees(asin(max(-1,min(1,up)))),azimuth=az,
                beam=beam,flux=min(1000,beam+diffuse))
