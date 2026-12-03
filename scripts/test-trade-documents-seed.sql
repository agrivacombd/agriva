insert into public.profiles (id, full_name, business_name, business_address, business_district) values
('00000000-0000-0000-0000-000000000001', 'Buyer One', 'Buyer One Ltd', 'Buyer address', 'Dhaka'),
('00000000-0000-0000-0000-000000000002', 'Seller One', 'Seller One Traders', 'Seller address', 'Dhaka'),
('00000000-0000-0000-0000-000000000003', 'Buyer Two', 'Buyer Two Ltd', 'Buyer two address', 'Rajshahi'),
('00000000-0000-0000-0000-000000000004', 'Seller Two', 'Seller Two Traders', 'Seller two address', 'Rajshahi'),
('00000000-0000-0000-0000-000000000005', 'Unrelated User', null, null, null);

insert into public.products (id, name, unit, unit_label)
values ('00000000-0000-0000-0000-000000000201', 'Potato', 'kg', 'kg');

insert into public.marketplace_orders (
  id,buyer_id,farmer_id,product_id,quantity,unit_price,delivery_fee,total_amount,
  payment_method,payment_status,shipping_address,checkout_id
) values (
  '00000000-0000-0000-0000-000000000101',
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000201',
  10,100,50,1050,'cod','pending',
  '{"fullName":"Buyer One","phone":"01700000000","district":"Dhaka","upazila":"Savar"}',
  '00000000-0000-0000-0000-000000000901'
);

insert into public.bulk_requests (id,buyer_id,product_name,quantity,unit,specification,district,upazila) values
('00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000001','Onion',2,'bag','Large size','Dhaka','Savar'),
('00000000-0000-0000-0000-000000000601','00000000-0000-0000-0000-000000000003','Rice',2,'bag','Miniket','Rajshahi','Boalia');

insert into public.bulk_request_items (id,request_id,product_name,quantity,unit,specification)
values ('00000000-0000-0000-0000-000000000302','00000000-0000-0000-0000-000000000301','Onion',2,'bag','Large size');

insert into public.bulk_quotes (
  id,request_id,wholesaler_id,unit_price,shipping_fee,extra_fee,details,lead_days,status
) values
('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000002',50,10,5,'Onion quote',3,'approved'),
('00000000-0000-0000-0000-000000000602','00000000-0000-0000-0000-000000000601','00000000-0000-0000-0000-000000000004',80,20,0,'Rice quote',2,'approved');

insert into public.bulk_item_offers (id,request_id,quote_id,item_id,unit_price,shipping_fee,extra_fee)
values ('00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000302',50,10,5);

insert into public.bulk_item_awards (item_id,offer_id,request_id,buyer_id)
values (
  '00000000-0000-0000-0000-000000000302',
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000301',
  '00000000-0000-0000-0000-000000000001'
);

insert into public.bulk_selections (request_id,quote_id,buyer_id)
values (
  '00000000-0000-0000-0000-000000000601',
  '00000000-0000-0000-0000-000000000602',
  '00000000-0000-0000-0000-000000000003'
);
