Grain: one row per Item x Quarter x Division x Store type. SRP varies across store type. List price, BSP and sales do not, and repeat across the two rows. Collapse store type using collapse_store_type() before aggregating any volume measure.
Population: synthetic Best Choice/Always Save-role items with a non-null national comparison item code and a successfully matched national counterpart.
Key dtypes: item_code, upc, natl_item_code, quarter, division, and store_type are strings so leading zeros and labels are preserved.
National counterparts are matched on normalized national item code, division, and quarter.
All exported column names use lowercase snake_case.
