import ENDPOINTS from "./EndPoints.js";
import APIMethods from "./apiMethods.js";

class ApiManager {
    static getAllOrders = () => {
        return APIMethods.get(ENDPOINTS.ORDERS());
    }

    static getTodayOrders = () => {
        return APIMethods.get(ENDPOINTS.ORDERS_TODAY());
    }

    static getSpecificOrder = (id) => {
        return APIMethods.get(ENDPOINTS.SPECIFIC_ORDER(id));
    }

    static getOrdersFrom = (date) => {
        return APIMethods.get(ENDPOINTS.ORDERS_FROM(date));
    }

    static newOrder = (data) => {
        return APIMethods.put(ENDPOINTS.ORDERS(), data);
    }

    static updateOrderStatus = (id, status) => {
        return APIMethods.patch(ENDPOINTS.SPECIFIC_ORDER(id), { status });
    }

    static deleteOrder = (id) => {
        return APIMethods.delete(ENDPOINTS.SPECIFIC_ORDER(id));
    }

    static getCustomerAddress = (customer_id) => {
        return APIMethods.get(ENDPOINTS.ADDRESS(customer_id));
    }

    static getAddress = (address_id) => {
        return APIMethods.get(ENDPOINTS.ADDRESS(address_id));
    }

    // This endpoint returns the bare customer (null for an order without one) rather than
    // { success, data }, so wrap it to match the others.
    static getOrderCustomerDetails = async (id) => {
        const res = await APIMethods.get(ENDPOINTS.ORDER_CUSTOMER_DETAILS(id));
        return res?.error ? { success: false, error: res.error } : { success: true, data: res };
    }

    static getOrdersBetween = (from, to) => {
        return APIMethods.get(ENDPOINTS.ORDERS_BETWEEN(from.toISOString(), to.toISOString()));
    }

    // Unfinished orders placed before the given time.
    static getOpenOrders = (before) => {
        return APIMethods.get(ENDPOINTS.OPEN_ORDERS(before.toISOString()));
    }

    static bulkCloseOrders = (ids) => {
        return APIMethods.post(ENDPOINTS.BULK_CLOSE_ORDERS(), { ids });
    }

    static broadcast = (post) => {
        return APIMethods.post(ENDPOINTS.BROADCAST(), post);
    }

    // How many customers want posts by email and by text as well.
    static getAudience = () => {
        return APIMethods.get(ENDPOINTS.AUDIENCE());
    }

    static getAppData = () => {
        return APIMethods.get(ENDPOINTS.APP_DATA());
    }

    static setAcceptingOrders = (accepting) => {
        return APIMethods.patch(ENDPOINTS.ACCEPTING_ORDERS(), { accepting });
    }

    static events = (token) => {
        return APIMethods.events(token);
    }
}
export default ApiManager;