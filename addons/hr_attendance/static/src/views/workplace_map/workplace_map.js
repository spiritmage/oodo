/*global L*/

import { Component, useEffect, onWillStart } from "@odoo/owl";
import { AssetsLoadingError, loadCSS, loadJS } from '@web/core/assets';
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { rpc } from "@web/core/network/rpc";
import { useService } from "@web/core/utils/hooks";
import { _t } from "@web/core/l10n/translation";
import { standardActionServiceProps } from "@web/webclient/actions/action_service";

class WorkplaceMap extends Component {
    static template = "hr_attendance.WorkplaceMap";
    static props = { ...standardActionServiceProps };
    setup() {
        this.leafletMap = null;
        this.marker = null;
        this.notification = useService("notification");
        this.orm = useService("orm");
        this.current_company_id = user.activeCompany.id;

        onWillStart(async () => {
            try {
                await Promise.all([
                    loadJS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'),
                    loadJS('https://unpkg.com/leaflet-control-geocoder/dist/Control.Geocoder.js'),
                    loadCSS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
                    loadCSS('https://unpkg.com/leaflet-control-geocoder/dist/Control.Geocoder.css'),
                ]);
                this.companyData = await this.orm.searchRead("res.company", [["id", "=", this.current_company_id]], ["country_id"])
                this.countryName = this.companyData[0].country_id ? this.companyData[0].country_id[1] : null;
            } catch (error) {
                if (!(error instanceof AssetsLoadingError)) {
                    throw error;
                }
            }
        });

        useEffect(
            () => {
                if (this.countryName) {
                   this.fetchAndCenterMap(this.countryName);
                }
                else{
                    this.notification.add(_t("No country selected for the company"), { type: "danger" });
                }
            }
        );
    }

    async fetchAndCenterMap(countryName){
        const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&country=${encodeURIComponent(countryName)}`
        );
        const geoData = await geoRes.json();

        if (geoData.length > 0) {
            const company_lat = parseFloat(geoData[0].lat);
            const company_lon = parseFloat(geoData[0].lon);
            this.leafletMap = L.map("workplace_map").setView([company_lat, company_lon], 5);
            this.leafletMap.attributionControl.setPrefix('<a href="https://leafletjs.com" title="A JavaScript library for interactive maps">Leaflet</a>');
        }

        // Tiles
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; <a href='http://www.openstreetmap.org/copyright'>OpenStreetMap</a>"
        }).addTo(this.leafletMap);

        this.leafletMap.on("click", (e) => {
            if (this.marker) this.leafletMap.removeLayer(this.marker);
            this.marker = L.marker(e.latlng).addTo(this.leafletMap);
            this.saveCoords(e.latlng.lat, e.latlng.lng);
        });

        // Added Search bar
        if (L.Control.Geocoder) {
            L.Control.geocoder({
                defaultMarkGeocode: false
            })
            .on("markgeocode", (e) => {
                const latlng = e.geocode.center;
                if (this.marker) this.leafletMap.removeLayer(this.marker);
                this.marker = L.marker(latlng).addTo(this.leafletMap);
                this.leafletMap.setView(latlng, 15);
                this.saveCoords(latlng.lat, latlng.lng);
            })
            .addTo(this.leafletMap);
        } else {
            this.notification.add(_t("Leaflet Geocoder not loaded"), { type: "danger" });
        }
    }

    async saveCoords(lat, lng) {
        try {
            await rpc("/web/dataset/call_kw/res.company/write", {
                model: "res.company",
                method: "write",
                args: [[this.current_company_id], {
                    workplace_latitude: lat,
                    workplace_longitude: lng,
                    workplace_location: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
                }],
                kwargs: {},
            });
        } catch (err) {
            this.notification.add(_t("Failed to save location") + err, { type: "danger" });
        }
    }
}

registry.category("actions").add("open_workplace_location_map", WorkplaceMap);
